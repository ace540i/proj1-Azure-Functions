import { Context } from '@azure/functions';
import { orderBy } from 'lodash';
import { ResultDataDTO } from '../../../types';
import ResultClassifier from './ResultClassifier';
import { TierResult } from './types';

export default class ResultGroupClassifier {
  // Used to compute classificationReason
  protected reasoningSteps: string[] = [];

  // Tiers for each subtest
  protected tiers: TierResult[] = [];

  protected hasClassified = false;

  protected pushReasoningSteps(steps: string[]): void {
    this.reasoningSteps = [...this.reasoningSteps, ...steps];
  }

  getReasoningSteps(): string[] {
    return this.reasoningSteps;
  }

  async classify(
    resultGroup: ResultDataDTO[],
    facilityType: number,
    patientType: number,
    context?: Context,
    key?: number,
  ): Promise<void> {
    context?.log.info('[classify] start: ', key);
    for (const resultItem of resultGroup) {
      const itemClassifier = new ResultClassifier();
      context?.log.info('start classify/classifyitem: ', key, resultItem?.orderTestCode, resultItem?.resultTestCode);
      await itemClassifier.classify(resultItem, resultGroup, facilityType, patientType, context, key);
      context?.log.info('end classify/classifyitem: ', key, resultItem?.orderTestCode, resultItem?.resultTestCode);
      const tierResult = itemClassifier.getFinalTier();

      if (tierResult) {
        this.tiers.push(tierResult);
      }

      this.pushReasoningSteps(itemClassifier.getReasoningSteps());
    }

    this.hasClassified = true;
    this.defineHighestTier();
    context?.log.info('[classify] end: ', key);
  }

  defineHighestTier(): void {
    const highestTier: TierResult | null = this.getHighestTier();

    if (highestTier) {
      this.pushReasoningSteps([`Highest Tier is ${highestTier.tierLevel}.`]);
    }
  }

  getHighestTier(): TierResult | null {
    if (!this.hasClassified) {
      throw new Error('You must run classify() method before getting highest tier.');
    }

    if (this.tiers.length > 0) {
      const sortedTiers = orderBy(this.tiers, ['tierLevel'], ['asc']);
      return sortedTiers[0];
    }

    return null;
  }
}
