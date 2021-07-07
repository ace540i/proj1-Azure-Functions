import { Context } from '@azure/functions';
import {
  AlertTypesEnum,
  IACTestResult,
  IAlertDataWithResults,
  IAlertDTO,
  IFacilityDetails,
  INonEligibleMessage,
  QueueStatusEnum,
  ResultDataDTO,
} from '../../types';
import { sendToServiceBusTopic } from '../../utils/serviceBus';
import { getFacilityInfo, IFacilityInfoResponse } from '../../utils/facilities';
import { getExistingAlert } from '../../HandleCorrectedResult/utils/entities';
import {
  createAlertObjectFromResultItem,
  mapToACTestResult,
} from '../../TierClassificationFunction/utils/mapper-ac-alert';
import { computeCallbackTime } from '../../TierClassificationFunction/utils/callback-time/compute-callback-time';
import { HOUSE_PROBLEM_ACCOUNT } from '../../TierClassificationFunction/types';
import * as apiClient from '../../services/api-client';
import { QueueStatusReasonEnum } from '../../types/AlertHistoryEnums';
import { hasAlertChanged } from '../../HandleCorrectedResult/utils/functions';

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

export const loadResultData = async (context: Context, resultData: ResultDataDTO[]): Promise<void> => {
  const facilityId = resultData[0].hlabNumber;
  const facilityAccountId = resultData[0].accountNumber ? resultData[0].accountNumber : '';

  let facilityInfo: IFacilityInfoResponse | null = null;

  try {
    facilityInfo = await getFacilityInfo(facilityId, facilityAccountId);
  } catch (e) {
    context.log.error('Facility not found, skipping cancelled result.');
    return;
  }

  if (resultData[0].testCategory && resultData[0].testCategory.toLowerCase() === 'micro') {
    await processSubGroup(context, resultData, facilityInfo.facility);
  } else {
    for (const subResult of resultData) {
      await processSubGroup(context, [subResult], facilityInfo.facility);
    }
  }
};

export const processSubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
): Promise<void> => {
  const existingAlert = await getExistingAlert(groupedResults[0]);

  if (!existingAlert) {
    try {
      await createTierZeroAlert(groupedResults, facility);
      return;
    } catch (e) {
      context.log.error('[ERROR] Unable to create Tier 0 alert for cancelled result.');
      context.log.error(e);

      throw e;
    }
  }

  try {
    await updateExistingAlert(existingAlert, groupedResults, facility);
  } catch (e) {
    context.log.error('[ERROR] Unable to update alert to Tier 0 for cancelled result.');
    context.log.error(e);

    throw e;
  }
};

export const createTierZeroAlert = async (
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
): Promise<void> => {
  const alertType = AlertTypesEnum.NORMAL;
  const alert = createAlertObjectFromResultItem(groupedResults);
  const tags: string[] = getCorrectedTag(alert.testResults);

  const alertPayload: IAlertDataWithResults = {
    ...alert,
    tier: 0,
    tags,
    alertType,
    classificationReason: 'Reportable cancellation, classified as Tier 0.',
    // Note: Reportable cancelled result is always considered as AKI for callback time calculation
    callBackByTime: await computeCallbackTime(2, 1, facility),
  };

  if (facility.facilityNum === HOUSE_PROBLEM_ACCOUNT) {
    alertPayload.hlabFacilityNumber = facility.hlabNum;
  }

  const savedAlert = await apiClient.createOrReplaceAlerts([alertPayload]);

  if (!alertPayload.testResults?.length) {
    return;
  }

  await Promise.all(
    savedAlert.map((alert) => {
      return apiClient.createOrReplaceTestResults(alert.id, alertPayload.testResults);
    }),
  );
};

export const updateExistingAlert = async (
  existingAlert: IAlertDTO,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
): Promise<void> => {
  // Note: Corrected result is always considered as AKI for callback time calculation
  const newCallbackTime = await computeCallbackTime(2, 1, facility);
  const newStatus = QueueStatusEnum.CALL;
  const testResults = mapToACTestResult(groupedResults);

  const newTags: string[] = existingAlert.tags.includes('Corrected') ? [] : getCorrectedTag(testResults);

  const alert: IAlertDTO = {
    ...existingAlert,
    tier: 0,
    queueStatus: newStatus,
    callBackByTime: newCallbackTime,
    tags: [...existingAlert.tags, ...newTags],
    classificationReason: 'Reportable cancellation, updated as Tier 0.',
    alertType: existingAlert.alertType,
  };

  await apiClient.updateAlert(alert.id, alert);

  if (hasAlertChanged(existingAlert, alert)) {
    await apiClient.createAlertHistoryItem({
      alertId: alert.id,
      user: 'System',
      contactName: null,
      userNotes: `Alert/exception updated from ${existingAlert.tier} to 0`,
      callBackByTime: newCallbackTime,
      queueStatus: QueueStatusEnum.CALL,
      queueStatusReason: QueueStatusReasonEnum.RECEIVED,
    });
  }

  await apiClient.createOrReplaceTestResults(alert.id, testResults);
};

const getCorrectedTag = (testResults: IACTestResult[]): string[] => {
  if (!testResults?.length) {
    return [];
  }

  return testResults.some((testResult) => testResult.resultComments?.toLowerCase().includes('the released value of'))
    ? ['Corrected']
    : [];
};
