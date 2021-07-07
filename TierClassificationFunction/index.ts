import { AzureFunction, Context } from '@azure/functions';
import { chunk, compact, omit } from 'lodash';
import { AlertTypesEnum, IAlertDataWithResults, IAlertDTO, IFacilityDetails, ResultDataDTO } from '../types';
import { createAlertObjectFromResultItem } from './utils/mapper-ac-alert';
import * as apiClient from '../services/api-client';
import { getFacilityTypeValue, getPatientTypeValue } from './utils/enum-mappers';
import { sendToServiceBusQueue, sendToServiceBusTopic } from '../utils/serviceBus';
import { computeTags } from './utils/tags';
import { applyTier1Exception, shouldBeIncludedInSummaryReport } from './utils/alerts';
import { computeCallbackTime } from './utils/callback-time/compute-callback-time';
import ResultGroupClassifier from './utils/classification/ResultGroupClassifier';
import { TierResult } from './utils/classification/types';
import { HOUSE_PROBLEM_ACCOUNT, PatientTypeEnum } from './types';

const tierClassificationFunction: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log.info('[ServiceBus] Tier Classification function processed message', groupedResults);
  context.log.info('[ServiceBus] Message count', groupedResults?.length);
  const key = groupedResults[0]?.alertCallDataPk;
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

  let alerts: IAlertDataWithResults[];

  if (groupedResults[0].testCategory && groupedResults[0].testCategory.toLowerCase() === 'micro') {
    alerts = [await classifySubGroup(context, groupedResults, facility, facilityType, patientType)];
  } else {
    alerts = await Promise.all(
      groupedResults.map((subResult) => {
        return classifySubGroup(context, [subResult], facility, facilityType, patientType);
      }),
    );
  }

  // Remove all possible undefined entries
  alerts = compact(alerts);

  if (!alerts.length) {
    context.log.warn('No alerts to generate in PLAC DB');
    return;
  }

  try {
    // Batch create/update alerts
    for (const chunkedAlerts of chunk(alerts, 500)) {
      const savedAlerts = await apiClient.createOrReplaceAlerts(chunkedAlerts.map((a) => omit(a, 'testResults')));

      if (!savedAlerts.length) {
        context.log.warn('No alerts was generated in PLAC DB');
        continue;
      }

      await Promise.all(
        savedAlerts.map(async (alert) => {
          // Generate immediate and/or summary pdf reports
          generateReports(alert, facility, patientType, context);

          if (!alert.testResults?.length) {
            return;
          }

          // Find the matched alertPayload to update test results by using unique alert identifiers
          const matchedAlertPayload = chunkedAlerts.find(
            (alertPayload) =>
              alertPayload.requisitionId === alert.requisitionId &&
              alertPayload.accessionNumber === alert.accessionNumber &&
              alertPayload.patientId === alert.patientId &&
              alertPayload.hlabFacilityNumber === alert.hlabFacilityNumber &&
              alertPayload.orderTestCode === alert.orderTestCode,
          );

          if (!matchedAlertPayload?.testResults?.length) {
            return;
          }

          // Create or Update alert's test results
          return apiClient.createOrReplaceTestResults(alert.id, matchedAlertPayload.testResults);
        }),
      );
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
  context.log.info('[ServiceBus] end Tier Classification function completed message', key);
};

const classifySubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
): Promise<IAlertDataWithResults | undefined> => {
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
  const alert: IAlertDataWithResults = {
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

  return await applyTier1Exception(alert, patientType, facility);
};

const generateReports = (alert: IAlertDTO, facility: IFacilityDetails, patientType: number, context: Context): void => {
  const hasValidTiers = alert.tier === 1 || alert.tier === 2;

  if (patientType !== PatientTypeEnum.SF && hasValidTiers) {
    context.log.info(`Send alert: ${alert.id} to IMMEDIATE_REPORT_QUEUE`);
    sendToServiceBusTopic(process.env.IMMEDIATE_REPORT_QUEUE, {
      id: alert.id,
      hlabNum: facility.hlabNum,
    });
  }

  if (shouldBeIncludedInSummaryReport(alert, patientType)) {
    context.log.info(`Send alert: ${alert.id} to REPORT_SUMMARY_QUEUE`);
    sendToServiceBusQueue(process.env.REPORT_SUMMARY_QUEUE, {
      id: alert.id,
      hlabNum: facility.hlabNum,
    });
  }
};

export default tierClassificationFunction;
