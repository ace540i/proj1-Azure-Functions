import { orderBy } from 'lodash';
import { ResultDataDTO } from '../../../types';
import { IClassificationRule, IEngineRule } from '../../types';
import * as apiClient from '../../../services/api-client';
import { formatClassificationRuleForEngine } from './rules';
import { getSubtestClassification } from './rules-parser';
import { TierResult } from './types';

const abnormalTiersByFlag: Record<string, number> = {
  AA: 2,
  AL: 2,
  AH: 2,
  EL: 3,
  EH: 3,
};

export default class ResultClassifier {
  // Used to compute classificationReason
  protected reasoningSteps: string[] = [];

  // Tier computed by classification rules engine
  protected computedTier = 0;

  // Custom tiers are defined if Custom Alert or Custom Exception flags are set in RR record
  protected customTier = 0;

  // Abnormal Flag tiers are defined if Abnormal Flag for the result record is one of AA, AL, AH, EL, EH.
  protected abnormalTier = 0;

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
  ): Promise<void> {
    this.evaluateAbnormalTier(resultItem);
    this.evaluateCustomTier(resultItem);
    await this.evaluateComputedTier(resultItem, resultGroup, facilityType, patientType);

    this.hasClassified = true;
  }

  getHighestTier(): TierResult | null {
    if (!this.hasClassified) {
      throw new Error('You must run classify() method before getting highest tier.');
    }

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

  protected evaluateAbnormalTier(resultItem: ResultDataDTO): void {
    if (resultItem.abnormalFlag && resultItem.abnormalFlag.length === 2) {
      if (abnormalTiersByFlag[resultItem.abnormalFlag] > 0) {
        this.abnormalTier = abnormalTiersByFlag[resultItem.abnormalFlag];
        this.pushReasoningStep(
          `Subtest ${resultItem.testCode} has ${resultItem.abnormalFlag} abnormal flag: assigning Abnormal Tier ${this.abnormalTier}`,
        );
      }
    }
  }

  protected evaluateCustomTier(resultItem: ResultDataDTO): void {
    const resultComments = resultItem.resultComments ? resultItem.resultComments.toLowerCase() : null;

    if (resultComments && resultComments.indexOf('custom alert') > -1) {
      this.customTier = 2;
      this.pushReasoningStep(
        `Subtest ${resultItem.testCode} marked as Custom Alert: assigning Custom Tier ${this.customTier}.`,
      );
    }

    if (resultComments && resultComments.indexOf('custom exception') > -1) {
      this.customTier = 3;
      this.pushReasoningStep(
        `Subtest ${resultItem.testCode} marked as Custom Exception: assigning Custom Tier ${this.customTier}.`,
      );
    }
  }

  protected async evaluateComputedTier(
    resultItem: ResultDataDTO,
    resultGroup: ResultDataDTO[],
    facilityType: number,
    patientType: number,
  ): Promise<void> {
    const engineRules: IEngineRule[] = await this.getTestClassificationRules(resultItem, facilityType, patientType);

    const tier = await getSubtestClassification(resultItem, engineRules, resultGroup);

    if (tier > 0) {
      this.computedTier = tier;
      this.pushReasoningStep(`Subtest ${resultItem.testCode} has Computed Tier ${tier}.`);
    } else {
      this.pushReasoningStep(`Subtest ${resultItem.testCode} does not have Computed Tier.`);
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
    let dbRules: IClassificationRule[] = await apiClient.fetchClassificationRules(
      facilityType,
      patientType,
      resultItem.compoundTestCode,
      'T',
    );

    if (!dbRules || (dbRules && dbRules.length === 0)) {
      dbRules = await apiClient.fetchClassificationRules(facilityType, patientType, resultItem.testCode, 'A');
    }

    const engineRules: IEngineRule[] = [];

    if (Array.isArray(dbRules) && dbRules.length > 0) {
      this.pushReasoningStep(
        `Evaluating subtest ${resultItem.testCode} with rules: ${dbRules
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
