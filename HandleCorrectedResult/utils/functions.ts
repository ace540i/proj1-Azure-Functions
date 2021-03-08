import { Context } from '@azure/functions';
import { isEqual, pick } from 'lodash';
import moment from 'moment';
import { AlertTypesEnum, IAlertDTO, QueueStatusEnum, ResultDataDTO } from '../../types';
import { IFacilityDetails } from '../../types/IFacilityDetails';
import ResultGroupClassifier from '../../TierClassificationFunction/utils/classification/ResultGroupClassifier';
import { TierResult } from '../../TierClassificationFunction/utils/classification/types';
import { getExistingAlert } from './entities';
import { sendToServiceBusTopic } from '../../utils/serviceBus';
import * as apiClient from '../../services/api-client';
import { computeCallbackTime } from '../../TierClassificationFunction/utils/callback-time/compute-callback-time';
import { QueueStatusReasonEnum } from '../../types/AlertHistoryEnums';
import { mapToACTestResult } from '../../TierClassificationFunction/utils/mapper-ac-alert';
import { createOrUpdateTestResult } from '../../TierClassificationFunction/utils/alerts';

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
    await sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason: 'Corrected results not classified.',
      resultData: groupedResults,
    });
    return;
  } else if (!existingAlert) {
    await sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, groupedResults);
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
      context.log('[ERROR] Unable to log exception.');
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
  const shouldApplyTier1Exception: boolean = isTier1Exception(newTier, groupedResults);

  // Note: Corrected result is always considered as AKI for callback time calculation
  let newCallbackTime = await computeCallbackTime(2, 1, facility);
  let newStatus = QueueStatusEnum.CALL;
  let updatedTier = newTier;

  if (shouldApplyTier1Exception && existingAlert.queueStatus !== QueueStatusEnum.DONE) {
    newCallbackTime = existingAlert.callBackByTime;
    newStatus = existingAlert.queueStatus;
  } else if (shouldApplyTier1Exception && existingAlert.queueStatus === QueueStatusEnum.DONE) {
    updatedTier = 2;
  }

  const alert: IAlertDTO = {
    ...existingAlert,
    tier: updatedTier,
    queueStatus: newStatus,
    callBackByTime: newCallbackTime,
    tags: !existingAlert.tags.includes('Corrected') ? [...existingAlert.tags, 'Corrected'] : [...existingAlert.tags],
    classificationReason: reasoningSteps.join(' '),
    alertType: AlertTypesEnum.CORRECTED,
  };

  await apiClient.updateAlert(alert.id, alert);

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
  }

  const testResults = mapToACTestResult(groupedResults);

  for (const testResult of testResults) {
    await createOrUpdateTestResult(alert.id, testResult);
  }
};

export const isTier1Exception = (newTier: number, groupedResults: ResultDataDTO[]): boolean => {
  // These test codes must be reported as tier 1 only if existing alert is still in CALL / CALLBACK status
  const tier1Exceptions = ['750', '750A', '750B', '764', '736', '777'];

  const doesTestCodeMatch =
    tier1Exceptions.includes(groupedResults[0].compoundTestCode) ||
    tier1Exceptions.includes(groupedResults[0].testCode);

  return doesTestCodeMatch && newTier === 1;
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
