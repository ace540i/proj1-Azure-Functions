import { Context } from '@azure/functions';
import { orderBy } from 'lodash';
import * as apiClient from '../../../services/api-client';
import { ResultDataDTO } from '../../../types';
import { IEngineRule } from '../../types';
import { tierClassificationCacheManager } from '../TierClassificationCacheManager';
import { formatClassificationRuleForEngine } from './rules';
import { getExceptionTier, getSubtestClassification } from './rules-parser';
import { TestResultTiers, TierResult } from './types';

const abnormalTiersByFlag: Record<string, number> = {
  AA: 2,
  AL: 2,
  AH: 2,
  EL: 3,
  EH: 3,
};
const EXCEPTION_RULES_CACHE_PREFIX = 'exception-rules';
const CLASSIFICATION_RULES_CACHE_PREFIX = 'classification-rules';

export default class ResultClassifier {
  // Used to compute classificationReason
  protected reasoningSteps: string[] = [];

  // Tier computed by classification rules engine
  protected computedTier = 0;

  // Custom tiers are defined if Custom Alert or Custom Exception flags are set in RR record
  protected customTier = 0;

  // Abnormal Flag tiers are defined if Abnormal Flag for the result record is one of AA, AL, AH, EL, EH.
  protected abnormalTier = 0;

  // Tier computed by exception rules, leave 'null' if no exception applies
  protected exceptionTier: number | null = null;

  protected hasClassified = false;

  protected pushReasoningStep(text: string): void {
    this.reasoningSteps.push(text);
  }

  getReasoningSteps(): string[] {
    return this.reasoningSteps;
  }

  async classify(
    resultItem: ResultDataDTO,
    resultGroup: ResultDataDTO[],
    facilityType: number,
    patientType: number,
    context?: Context,
    key?: number,
  ): Promise<void> {
    context?.log.info('start evaluateAbnormalTier: ', key);
    this.evaluateAbnormalTier(resultItem);
    context?.log.info('end evaluateAbnormalTier: ', key);

    context?.log.info('start evaluateCustomTier: ', key);
    this.evaluateCustomTier(resultItem);
    context?.log.info('end evaluateCustomTier: ', key);

    context?.log.info('start evaluateComputedTier: ', key);
    await this.evaluateComputedTier(resultItem, resultGroup, facilityType, patientType, context, key);
    context?.log.info('end evaluateComputedTier: ', key);

    const highestTier = this.getHighestTier();
    const highestTierLevel = highestTier ? highestTier.tierLevel : 0;

    context?.log.info('start evaluateExceptionTier: ', key);
    await this.evaluateExceptionTier(
      resultItem,
      {
        highestTier: highestTierLevel,
        customTier: this.customTier,
        computedTier: this.computedTier,
        abnormalTier: this.abnormalTier,
      },
      facilityType,
      patientType,
      context,
      key,
    );
    context?.log.info('end evaluateExceptionTier: ', key);
    this.hasClassified = true;
  }

  protected getHighestTier(): TierResult | null {
    const tiers: TierResult[] = [];

    if (this.computedTier > 0) {
      tiers.push({
        tierType: 'computed',
        tierLevel: this.computedTier,
      });
    }

    if (this.customTier > 0) {
      tiers.push({
        tierType: 'custom',
        tierLevel: this.customTier,
      });
    }

    if (this.abnormalTier > 0) {
      tiers.push({
        tierType: 'abnormal',
        tierLevel: this.abnormalTier,
      });
    }

    if (tiers.length > 0) {
      const sortedTiers = orderBy(tiers, ['tierLevel'], ['asc']);
      return sortedTiers[0];
    }

    return null;
  }

  getFinalTier(): TierResult | null {
    if (!this.hasClassified) {
      throw new Error('You must run classify() method before getting highest tier.');
    }

    if (this.exceptionTier) {
      return {
        tierType: 'exception',
        tierLevel: this.exceptionTier,
      };
    }

    return this.getHighestTier();
  }

  protected evaluateAbnormalTier(resultItem: ResultDataDTO): void {
    if (resultItem.abnormalFlag && resultItem.abnormalFlag.length === 2) {
      if (abnormalTiersByFlag[resultItem.abnormalFlag] > 0) {
        this.abnormalTier = abnormalTiersByFlag[resultItem.abnormalFlag];
        this.pushReasoningStep(
          `Subtest ${resultItem.resultTestCode} has ${resultItem.abnormalFlag} abnormal flag: assigning Abnormal Tier ${this.abnormalTier}`,
        );
      }
    }
  }

  protected evaluateCustomTier(resultItem: ResultDataDTO): void {
    const resultComment = resultItem.resultComment ? resultItem.resultComment.toLowerCase() : null;

    if (!resultComment) {
      return;
    }

    if (resultComment.indexOf('custom alert') > -1) {
      this.customTier = 2;
      this.pushReasoningStep(
        `Subtest ${resultItem.resultTestCode} marked as Custom Alert: assigning Custom Tier ${this.customTier}.`,
      );
    } else if (resultComment.indexOf('custom exception') > -1) {
      this.customTier = 3;
      this.pushReasoningStep(
        `Subtest ${resultItem.resultTestCode} marked as Custom Exception: assigning Custom Tier ${this.customTier}.`,
      );
    }
  }

  protected async evaluateComputedTier(
    resultItem: ResultDataDTO,
    resultGroup: ResultDataDTO[],
    facilityType: number,
    patientType: number,
    context?: Context,
    key?: number,
  ): Promise<void> {
    context?.log.info('start getTestClassificationRules: ', key);
    const engineRules: IEngineRule[] = await this.getTestClassificationRules(resultItem, facilityType, patientType);
    context?.log.info('end getTestClassificationRules: ', key);

    context?.log.info('start getSubtestClassification: ', key);
    const tier = await getSubtestClassification(resultItem, engineRules, resultGroup);
    context?.log.info('end getSubtestClassification: ', key);

    if (tier > 0) {
      this.computedTier = tier;
      this.pushReasoningStep(`Subtest ${resultItem.resultTestCode} has Computed Tier ${tier}.`);
    } else {
      this.pushReasoningStep(`Subtest ${resultItem.resultTestCode} does not have Computed Tier.`);
    }
  }

  protected async evaluateExceptionTier(
    resultItem: ResultDataDTO,
    tiers: TestResultTiers,
    facilityType: number,
    patientType: number,
    context?: Context,
    key?: number,
  ): Promise<void> {
    context?.log.info('start evaluateExceptionTier/getExceptionRules: ', key);
    const engineRules: IEngineRule[] = await this.getExceptionRules(
      resultItem,
      facilityType,
      patientType,
      context,
      key,
    );
    context?.log.info('end evaluateExceptionTier/getExceptionRules: ', key);

    context?.log.info('start evaluateExceptionTier/getExceptionTier: ', key);
    const tier = await getExceptionTier(resultItem, engineRules, tiers);
    context?.log.info('end evaluateExceptionTier/getExceptionTier: ', key);
    if (tier > 0) {
      this.exceptionTier = tier;
      this.pushReasoningStep(`Subtest ${resultItem.resultTestCode} has Tier ${tier} from exception rules.`);
    }
  }

  /**
   * Get Tier classification by
   * 1) facility type
   * 2) patient type
   * 3) Test or Analyte code
   * 4) Test or Analyte code Type
   * @param resultItem
   * @param facilityType
   * @param patientType
   */
  protected async getTestClassificationRules(
    resultItem: ResultDataDTO,
    facilityType: number,
    patientType: number,
  ): Promise<IEngineRule[]> {
    // rules for T test
    let dbRules = tierClassificationCacheManager.getCachedClassificationRules({
      facilityType,
      patientType,
      resultTestCode: resultItem.orderTestCode,
      codeType: 'T',
    });
    if (!dbRules) {
      dbRules = await apiClient.fetchClassificationRules(facilityType, patientType, resultItem.orderTestCode, 'T');
    }
    // rules for A test
    if (!dbRules || (dbRules && dbRules.length === 0)) {
      dbRules = tierClassificationCacheManager.getCachedClassificationRules({
        facilityType,
        patientType,
        resultTestCode: resultItem.resultTestCode,
        codeType: 'A',
      });
      if (!dbRules) {
        dbRules = await apiClient.fetchClassificationRules(facilityType, patientType, resultItem.resultTestCode, 'A');
      }
    }

    const engineRules: IEngineRule[] = [];

    if (Array.isArray(dbRules) && dbRules.length > 0) {
      this.pushReasoningStep(
        `Evaluating subtest ${resultItem.resultTestCode} with rules: ${dbRules
          .map((rule) => `${rule.id} (tier ${rule.tier})`)
          .join(', ')}.`,
      );

      for (const dbRule of dbRules) {
        try {
          engineRules.push(formatClassificationRuleForEngine(dbRule));
        } catch (e) {
          this.pushReasoningStep(`Rule ${dbRule.id} is invalid and will be ignored.`);
        }
      }
    }

    return engineRules;
  }

  protected async getExceptionRules(
    resultItem: ResultDataDTO,
    facilityType: number,
    patientType: number,
    context?: Context,
    key?: number,
  ): Promise<IEngineRule[]> {
    let dbRules = tierClassificationCacheManager.getCachedExceptionRules({
      facilityType,
      patientType,
      resultTestCode: resultItem.resultTestCode,
      codeType: 'T',
    });
    if (!dbRules) {
      context?.log.info('start getExceptionRules by TestCode: ', key);
      dbRules = await apiClient.fetchExceptionRules(facilityType, patientType, resultItem.orderTestCode, 'T');
      context?.log.info('end getExceptionRules by TestCode: ', key);
    }
    if (!dbRules || (dbRules && dbRules.length === 0)) {
      dbRules = tierClassificationCacheManager.getCachedExceptionRules({
        facilityType,
        patientType,
        resultTestCode: resultItem.resultTestCode,
        codeType: 'A',
      });
      if (!dbRules) {
        context?.log.info('start getExceptionRules by ResultCode: ', key);
        dbRules = await apiClient.fetchExceptionRules(facilityType, patientType, resultItem.resultTestCode, 'A');
        context?.log.info('end getExceptionRules by ResultCode: ', key);
      }
    }

    const engineRules: IEngineRule[] = [];

    if (Array.isArray(dbRules) && dbRules.length > 0) {
      this.pushReasoningStep(
        `Evaluating subtest ${resultItem.resultTestCode} with exception rules: ${dbRules
          .map((rule) => `${rule.id} (tier ${rule.tier})`)
          .join(', ')}.`,
      );

      for (const dbRule of dbRules) {
        try {
          engineRules.push(formatClassificationRuleForEngine(dbRule));
        } catch (e) {
          this.pushReasoningStep(`Rule ${dbRule.id} is invalid and will be ignored.`);
        }
      }
    }

    return engineRules;
  }
}
