import { AzureFunction, Context } from '@azure/functions';
import { AlertTypesEnum, IAlertDataWithResults, IFacilityDetails, ResultDataDTO } from '../types';
import { createAlertObjectFromResultItem } from './utils/mapper-ac-alert';
import * as apiClient from '../services/api-client';
import { getFacilityTypeValue, getPatientTypeValue } from './utils/enum-mappers';
import { sendToServiceBusQueue, sendToServiceBusTopic } from '../utils/serviceBus';
import { computeTags } from './utils/tags';
import { applyTier1Exception, pushAlertToPlac, shouldBeIncludedInSummaryReport } from './utils/alerts';
import { computeCallbackTime } from './utils/callback-time/compute-callback-time';
import ResultGroupClassifier from './utils/classification/ResultGroupClassifier';
import { TierResult } from './utils/classification/types';
import { HOUSE_PROBLEM_ACCOUNT, PatientTypeEnum } from './types';

const tierClassificationFunction: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log.info('[ServiceBus] Tier Classification function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log.error('Given result data is not a valid array.');
    return;
  }

  // Step 1: fetch FacilityInfo from PLAC API
  // If no facility found, skip this test

  const facilityId = groupedResults[0].hlabNumber;
  const facilityAccountId = groupedResults[0].accountNumber ? groupedResults[0].accountNumber : '';

  let facility;
  let facilityType: number;
  let patientType: number;

  try {
    facility = await apiClient.getFacilityByHlabNumAndAccountNum(facilityId, facilityAccountId);
    facilityType = getFacilityTypeValue(facility.intExtStudy as string);
    patientType = getPatientTypeValue(groupedResults[0].patientType);
  } catch (e) {
    context.log.error('Error while fetching facility type, skipping.');
    context.log.error(e.message);
    throw e;
  }

  if (groupedResults[0].testCategory && groupedResults[0].testCategory.toLowerCase() === 'micro') {
    await classifySubGroup(context, groupedResults, facility, facilityType, patientType);
  } else {
    for (const subResult of groupedResults) {
      await classifySubGroup(context, [subResult], facility, facilityType, patientType);
    }
  }
};

const classifySubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
) => {
  const tags: string[] = computeTags(facility, groupedResults);
  let alertType = AlertTypesEnum.NORMAL;

  // Step 2 : Classify subgroup, based on json rules, custom flag and abnormal flag

  const classifier = new ResultGroupClassifier();
  await classifier.classify(groupedResults, facilityType, patientType);

  const highestTier: TierResult = classifier.getHighestTier();
  const reasoningSteps = classifier.getReasoningSteps();

  // Step 3 : check for corrected flag

  for (const subResult of groupedResults) {
    if (subResult.resultComment && subResult.resultComment.indexOf('The previously reported result of') > -1) {
      alertType = AlertTypesEnum.CORRECTED;
    }
  }

  // Step 4A: If no Tier found, ignore the test - send it to 'non-eligible' service bus topic

  if (!highestTier) {
    context.log.info('Sending to non-eligible topic');

    sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason: 'Test results not classified.',
      resultData: groupedResults,
    });
    return;
  }

  // Step 4B : if a tier matches, create the alert, using PLAC API client

  reasoningSteps.push(`Alert classified as Tier ${highestTier.tierLevel}.`);

  let alert: IAlertDataWithResults = {
    ...createAlertObjectFromResultItem(groupedResults),
    tier: highestTier.tierLevel,
    tags,
    alertType,
    classificationReason: reasoningSteps.join(' '),
    callBackByTime: await computeCallbackTime(highestTier.tierLevel, patientType, facility),
  };

  if (facility.facilityNum === HOUSE_PROBLEM_ACCOUNT) {
    alert.hlabFacilityNumber = facility.hlabNum;
  }

  context.log.info('Sending alert with tier: ', highestTier.tierLevel);

  // Step 4C: apply exceptions for culture results updated after moved to DONE status

  alert = await applyTier1Exception(alert, patientType, facility);

  try {
    const savedAlert = await pushAlertToPlac(alert);
    const hasValidTiers = savedAlert.tier === 1 || savedAlert.tier === 2;

    if (patientType !== PatientTypeEnum.SF && hasValidTiers) {
      context.log.info(`Send alert: ${savedAlert.id} to IMMEDIATE_REPORT_QUEUE`);
      sendToServiceBusTopic(process.env.IMMEDIATE_REPORT_QUEUE, {
        id: savedAlert.id,
        hlabNum: facility.hlabNum,
      });
    }

    if (shouldBeIncludedInSummaryReport(savedAlert, patientType)) {
      context.log.info(`Send alert: ${savedAlert.id} to REPORT_SUMMARY_QUEUE`);
      sendToServiceBusQueue(process.env.REPORT_SUMMARY_QUEUE, {
        id: savedAlert.id,
        hlabNum: facility.hlabNum,
      });
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to create alert for given test.', e.message);

    try {
      // TODO: in a next iteration, we will send a message to sbs-process-error service bus when it will be created in azure
      // API Client Call to be moved in a dedicated service bus triggered function

      await apiClient.logException({
        process: 'TierClassification',
        errorText: 'Exception occurred after call to pushAlertToPlac()',
        errorData: {
          message: e.message,
          rawException: e,
        },
        processData: {
          alertData: {
            ...alert,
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

    // Make sure to rethrow the exception so that Azure can handle it
    throw e;
  }
};

export default tierClassificationFunction;
