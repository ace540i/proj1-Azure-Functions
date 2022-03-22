import { Context } from '@azure/functions';
import { isEqual, pick } from 'lodash';
import moment from 'moment';
import * as apiClient from '../../services/api-client';
import { PatientTypeEnum } from '../../TierClassificationFunction/types';
import { computeCallbackTime } from '../../TierClassificationFunction/utils/callback-time/compute-callback-time';
import ResultGroupClassifier from '../../TierClassificationFunction/utils/classification/ResultGroupClassifier';
import { TierResult } from '../../TierClassificationFunction/utils/classification/types';
import {
  createAlertObjectFromResultItem,
  mapToACTestResult,
} from '../../TierClassificationFunction/utils/mapper-ac-alert';
import {
  AlertTypesEnum,
  IAlertDataWithResults,
  IAlertDTO,
  IFacilityDetails,
  QueueStatusEnum,
  ResultDataDTO,
} from '../../types';
import { QueueStatusReasonEnum } from '../../types/AlertHistoryEnums';
import ServiceBusBuffer from '../../utils/service-bus/ServiceBusBuffer';
import { getExistingAlert } from './entities';

const serviceBusBuffer = new ServiceBusBuffer();
export const sendMessages = async (context?: Context) => {
  serviceBusBuffer.context = context;
  await serviceBusBuffer.execute();
};

export const discardSubGroup = (groupedResults: ResultDataDTO[]): void => {
  serviceBusBuffer.sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
    reason: 'Corrected result test code is in ignore list.',
    resultData: groupedResults,
  });
};

export const processSubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
): Promise<void> => {
  // Step 3 : Classify

  const classifier = new ResultGroupClassifier();
  await classifier.classify(groupedResults, facilityType, patientType);

  const highestTier: TierResult | null = classifier.getHighestTier();
  const reasoningSteps = classifier.getReasoningSteps();

  // Step 4: if no existing alert, send to non-eligible or to regular topic depending on the Tier result
  const existingAlert = await getExistingAlert(groupedResults[0]);

  if (!existingAlert && !highestTier) {
    await createTierZeroAlert(groupedResults, facility, facilityType, patientType);
    return;
  } else if (!existingAlert) {
    serviceBusBuffer.sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, groupedResults);
    return;
  }

  const newTier: number = highestTier ? highestTier.tierLevel : 0;

  try {
    await updateExistingAlert(existingAlert, newTier, groupedResults, facility, reasoningSteps);
  } catch (e) {
    try {
      await apiClient.logException({
        process: 'HandleCorrectedResult',
        errorText: 'Exception occurred after call to updateExistingAlert()',
        errorData: {
          message: e.message,
          rawException: e,
        },
        processData: {
          alertData: {
            ...existingAlert,
          },
          functionPayload: {
            groupedResults,
            facility,
            facilityType,
            patientType,
          },
        },
      });
    } catch {
      context.log.error('[ERROR] Unable to log exception.');
    }
  }
};

export const updateExistingAlert = async (
  existingAlert: IAlertDTO,
  newTier: number,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  reasoningSteps: string[],
): Promise<void> => {
  // Note: Corrected result is always considered as AKI for callback time calculation
  const newCallbackTime = await computeCallbackTime(2, 1, facility);
  const newStatus = QueueStatusEnum.CALL;

  const alert: IAlertDTO = {
    ...existingAlert,
    tier: newTier,
    queueStatus: newStatus,
    callBackByTime: newCallbackTime,
    tags: !existingAlert.tags.includes('Corrected') ? [...existingAlert.tags, 'Corrected'] : [...existingAlert.tags],
    classificationReason: reasoningSteps.join(' '),
    alertType: AlertTypesEnum.CORRECTED,
  };

  await apiClient.createOrReplaceAlerts([alert]);

  /* await apiClient.updateAlert(alert.id, alert);

  if (hasAlertChanged(existingAlert, alert)) {
    await apiClient.createAlertHistoryItem({
      alertId: alert.id,
      user: 'System',
      contactName: null,
      userNotes: `Alert/exception updated from ${existingAlert.tier} to ${newTier}`,
      callBackByTime: newCallbackTime,
      queueStatus: QueueStatusEnum.CALL,
      queueStatusReason: QueueStatusReasonEnum.RECEIVED,
    });
  }*/

  const testResults = mapToACTestResult(groupedResults);

  await apiClient.createOrReplaceTestResults(alert.id, testResults);
};

export const hasAlertChanged = (existingAlert: IAlertDTO, newAlert: IAlertDTO): boolean => {
  // Comparable properties are based on AlertHistory columns
  const comparableProperties = ['queueStatus', 'queueStatusReason', 'tier', 'callBackByTime'];

  const alert1 = {
    ...pick(existingAlert, comparableProperties),
    callBackByTime: moment.utc(existingAlert.callBackByTime).toISOString(),
  };

  const alert2 = {
    ...pick(newAlert, comparableProperties),
    callBackByTime: moment.utc(newAlert.callBackByTime).toISOString(),
  };

  return !isEqual(alert1, alert2);
};

export const createTierZeroAlert = async (
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
): Promise<void> => {
  let alertType = AlertTypesEnum.NORMAL;

  for (const subResult of groupedResults) {
    if (subResult.resultComment && subResult.resultComment.indexOf('The previously reported result of') > -1) {
      alertType = AlertTypesEnum.CORRECTED;
    }
  }

  const alertPayload: IAlertDataWithResults = {
    ...createAlertObjectFromResultItem(groupedResults),
    tier: 0,
    tags: ['Corrected'],
    alertType,
    hlabFacilityNumber: facility.hlabNum,
    hlabFacilityAccountNumber: `${facility.facilityNum}${facility.location}`,
    classificationReason: 'Non-Alert/Non-Exception corrected to Non-Alert/Non-Exception',
    // Note: Corrected result is always considered as AKI for callback time calculation
    callBackByTime: await computeCallbackTime(2, 1, facility),
  };

  const [savedAlert] = await apiClient.createOrReplaceAlerts([alertPayload]);

  if (alertPayload.testResults?.length) {
    await apiClient.createOrReplaceTestResults(savedAlert.id, alertPayload.testResults);
  }

  if (patientType !== PatientTypeEnum.SF) {
    serviceBusBuffer.sendToServiceBusTopic(process.env.IMMEDIATE_REPORT_QUEUE, {
      id: savedAlert.id,
      hlabNum: savedAlert.hlabFacilityNumber,
    });
  }

  if (patientType !== PatientTypeEnum.SF) {
    serviceBusBuffer.sendToServiceBusQueue(process.env.REPORT_SUMMARY_QUEUE, {
      id: savedAlert.id,
      hlabNum: facility.hlabNum,
    });
  }
};
