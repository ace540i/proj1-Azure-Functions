import { Context } from '@azure/functions';
import { GroupedResultData } from '../../types';

export const logLoadingRulesResults = (
  context: Context,
  groupedCanceled: GroupedResultData,
  groupedEligible: GroupedResultData,
  groupedNonEligible: GroupedResultData,
): void => {
  for (const group of groupedCanceled) {
    context.log.info(
      `RequisitionId ${group[0].requisitionId} with Test Code ${group[0].compoundTestCode} is canceled.`,
    );
  }

  for (const group of groupedEligible) {
    context.log.info(
      `RequisitionId ${group[0].requisitionId} with Test Code ${group[0].compoundTestCode} is eligible.`,
    );
  }

  for (const group of groupedNonEligible) {
    context.log.info(
      `RequisitionId ${group[0].requisitionId} with Test Code ${group[0].compoundTestCode} is non-eligible.`,
    );
  }
};
