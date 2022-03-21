import { Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import { GroupedResultData } from '../types';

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
export const logQueueMessages = (
  context: Context,
  queueMessages: ServiceBusReceivedMessage[],
  messageType: string,
): void => {
  queueMessages.forEach((message) => {
    context.log.verbose(`${messageType} message plac ID  ${message.body.id}`);
    context.log.verbose(`${messageType} message enqueuedTimeUtc ${message.enqueuedTimeUtc}`);
  });
};
