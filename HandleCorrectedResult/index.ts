import { AzureFunction, Context } from '@azure/functions';
import { AlertTypesEnum, IAlertDTO, QueueStatusEnum, ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { isTestCodeExcluded } from './utils/exclusions';
import { getExistingAlert } from './utils/entities';
import ResultGroupClassifier from '../TierClassificationFunction/utils/classification/ResultGroupClassifier';
import * as apiClient from '../services/api-client';
import { getPatientTypeValue } from '../TierClassificationFunction/utils/enum-mappers';
import { IFacilityDetails } from '../types/IFacilityDetails';
import { TierResult } from '../TierClassificationFunction/utils/classification/types';
import { computeCallbackTime } from '../TierClassificationFunction/utils/callback-time/compute-callback-time';
import { mapToACTestResult } from '../TierClassificationFunction/utils/mapper-ac-alert';
import { QueueStatusReasonEnum } from '../types/AlertHistoryEnums';
import { createOrUpdateTestResult } from '../TierClassificationFunction/utils/alerts';
import { getFacilityInfo, IFacilityInfoResponse } from '../utils/facilities';

const handleCorrectedResult: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log('[ServiceBus] Tier Classification function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log('Given result data is not a valid array.');
    return;
  }

  // Step 1 : Handle excluded codes

  if (isTestCodeExcluded(groupedResults)) {
    await sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason: 'Corrected result test code is in ignore list.',
      resultData: groupedResults,
    });
    return;
  }

  // Step 2 : get facility and patient info
  // If no facility found, skip this test

  const patientType: number = getPatientTypeValue(groupedResults[0].patientType);
  const facilityId = groupedResults[0].receivingFacility1;
  const eastWestFlag = groupedResults[0].eastWestFlag;

  let facilityInfo: IFacilityInfoResponse | null = null;

  try {
    facilityInfo = await getFacilityInfo(facilityId, eastWestFlag);
  } catch (e) {
    context.log('Facility not found, skipping corrected result.');
    return;
  }

  if (groupedResults[0].orderMethod && groupedResults[0].orderMethod.toLowerCase() === 'micro') {
    await processSubGroup(context, groupedResults, facilityInfo.facility, facilityInfo.facilityType, patientType);
  } else {
    for (const subResult of groupedResults) {
      await processSubGroup(context, [subResult], facilityInfo.facility, facilityInfo.facilityType, patientType);
    }
  }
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
  // Note: Corrected result is always considered as AKI for callback time calculation
  const newCallbackTime = computeCallbackTime(2, 1, facility);
  const newStatus = QueueStatusEnum.CALL;

  const alert: IAlertDTO = {
    ...existingAlert,
    tier: newTier,
    queueStatus: newStatus,
    callBackByTime: newCallbackTime,
    tags: [...existingAlert.tags, 'Corrected'],
    classificationReason: reasoningSteps.join(' '),
    alertType: AlertTypesEnum.CORRECTED,
  };

  await apiClient.updateAlert(alert.id, alert);

  await apiClient.createAlertHistoryItem({
    alertId: alert.id,
    user: 'System',
    contactName: null,
    userNotes: `Alert/exception updated from ${existingAlert.tier} to ${newTier}`,
    callBackByTime: newCallbackTime,
    queueStatus: QueueStatusEnum.CALL,
    queueStatusReason: QueueStatusReasonEnum.RECEIVED,
  });

  const testResults = mapToACTestResult(groupedResults);

  for (const testResult of testResults) {
    await createOrUpdateTestResult(alert.id, testResult);
  }
};

export default handleCorrectedResult;
