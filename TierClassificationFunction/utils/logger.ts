import { Context } from '@azure/functions';
import { GroupedResultData } from '../../types';

export const logLoadingRulesResults = (
  context: Context,
  groupedCanceled: GroupedResultData,
  groupedEligible: GroupedResultData,
  groupedNonEligible: GroupedResultData,
): void => {
  for (const group of groupedCanceled) {
    context.log.verbose(
      `RequisitionId ${group[0].requisitionId} with Test Code ${group[0].orderTestCode} is canceled.`,
    );
  }

  for (const group of groupedEligible) {
    context.log.verbose(
      `RequisitionId ${group[0].requisitionId} with Test Code ${group[0].orderTestCode} is eligible.`,
    );
  }

  for (const group of groupedNonEligible) {
    context.log.verbose(
      `RequisitionId ${group[0].requisitionId} with Test Code ${group[0].orderTestCode} is non-eligible.`,
    );
  }
};
