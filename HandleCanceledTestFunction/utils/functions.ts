import { INonEligibleMessage, ResultDataDTO } from '../../types';
import { sendToServiceBusTopic } from '../../utils/serviceBus';

export const isCancellationReasonReportable = (reason: string): boolean => {
  const ignoredReasons = [
    'Test canceled: not needed.',
    'Canceled by OLA',
    'Tests canceled; no tubes received for this order.',
    'Non reportable cancellation',
    'New York water',
    'Urine not required.',
    'Conflicting or overlapping test.',
    'Duplicate order.',
    'Duplicate order.',
    'Cancelled per OLA Dup Seq',
  ];

  return !ignoredReasons.includes(reason);
};

export const discardResultData = async (reason: string, resultData: ResultDataDTO[]): Promise<void> => {
  const nonEligibleMessage: INonEligibleMessage = { reason, resultData };
  await sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, nonEligibleMessage);
};

export const loadResultData = async (resultData: ResultDataDTO[]): Promise<void> => {
  await sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, resultData);
};
