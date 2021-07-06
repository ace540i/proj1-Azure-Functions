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
  const key = groupedResults[0]?.alertCallDataPk;
  //context.log.info('[ServiceBus] Tier Classification function received message', groupedResults);
  context.log.info('[ServiceBus] start Tier Classification function received message', key, groupedResults?.length);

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
    context.log.info('start getFacilityByHlabNumAndAccountNum: ', key);
    facility = await apiClient.getFacilityByHlabNumAndAccountNum(facilityId, facilityAccountId);
    context.log.info('end getFacilityByHlabNumAndAccountNum: ', key);
    facilityType = getFacilityTypeValue(facility.intExtStudy as string);
    patientType = getPatientTypeValue(groupedResults[0].patientType);
  } catch (e) {
    context.log.error('Error while fetching facility type, skipping.', key);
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
  context.log.info('[ServiceBus] end Tier Classification function completed message', key);
};

const classifySubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
) => {
  const key = groupedResults[0].alertCallDataPk;
  context.log.info('[classifySubGroup] start: ', key);
  const tags: string[] = computeTags(facility, groupedResults);
  let alertType = AlertTypesEnum.NORMAL;

  // Step 2 : Classify subgroup, based on json rules, custom flag and abnormal flag

  const classifier = new ResultGroupClassifier();

  context.log.info('start classifySubGroup/classify: ', key);
  await classifier.classify(groupedResults, facilityType, patientType, context, key);
  context.log.info('end classifySubGroup/classify: ', key);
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
    context.log.info('Starting Send to non-eligible topic: ', key);
    sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason: 'Test results not classified.',
      resultData: groupedResults,
    });
    context.log.info('Completed Sending to non-eligible topic: ', key);
    context.log.info('[classifySubGroup] complete: ', key);
    return;
  }

  // Step 4B : if a tier matches, create the alert, using PLAC API client

  reasoningSteps.push(`Alert classified as Tier ${highestTier.tierLevel}.`);

  context.log.info('start creating alert object: ', key);
  let alert: IAlertDataWithResults = {
    ...createAlertObjectFromResultItem(groupedResults),
    tier: highestTier.tierLevel,
    tags,
    alertType,
    classificationReason: reasoningSteps.join(' '),
    callBackByTime: await computeCallbackTime(highestTier.tierLevel, patientType, facility, context, key),
  };
  context.log.info('end creating alert object: ', key);

  if (facility.facilityNum === HOUSE_PROBLEM_ACCOUNT) {
    alert.hlabFacilityNumber = facility.hlabNum;
  }

  context.log.info('Sending alert with tier: ', highestTier.tierLevel);

  // Step 4C: apply exceptions for culture results updated after moved to DONE status
  context.log.info('Start applyTier1Exception: ', key);
  alert = await applyTier1Exception(alert, patientType, facility);
  context.log.info('Completed applyTier1Exception: ', key);

  try {
    context.log.info('Start pushAlertToPlac: ', key);
    const savedAlert = await pushAlertToPlac(alert);
    context.log.info('completed pushAlertToPlac: ', key);
    const hasValidTiers = savedAlert.tier === 1 || savedAlert.tier === 2;

    if (patientType !== PatientTypeEnum.SF && hasValidTiers) {
      context.log.info(`Send alert: ${savedAlert.id} to IMMEDIATE_REPORT_QUEUE`);
      context.log.info('Start sending to IMMEDIATE_REPORT_QUEUE: ', key);
      sendToServiceBusTopic(process.env.IMMEDIATE_REPORT_QUEUE, {
        id: savedAlert.id,
        hlabNum: facility.hlabNum,
      });
      context.log.info('Complete sending to IMMEDIATE_REPORT_QUEUE: ', key);
    }

    if (shouldBeIncludedInSummaryReport(savedAlert, patientType)) {
      context.log.info(`Send alert: ${savedAlert.id} to REPORT_SUMMARY_QUEUE`);
      context.log.info('Start sending to REPORT_SUMMARY_QUEUE: ', key);
      sendToServiceBusQueue(process.env.REPORT_SUMMARY_QUEUE, {
        id: savedAlert.id,
        hlabNum: facility.hlabNum,
      });
      context.log.info('Complete sending to REPORT_SUMMARY_QUEUE: ', key);
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to create alert for given test.', e.message);

    try {
      // TODO: in a next iteration, we will send a message to sbs-process-error service bus when it will be created in azure
      // API Client Call to be moved in a dedicated service bus triggered function
      context.log.info('Start logException: ', key);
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
      context.log.info('Complete logException: ', key);
    } catch {
      context.log.error('[ERROR] Unable to log exception.');
    }

    // Make sure to rethrow the exception so that Azure can handle it
    throw e;
  }
  context.log.info('[classifySubGroup] complete: ', key);
};

export default tierClassificationFunction;
