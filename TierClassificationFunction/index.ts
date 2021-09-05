import { AzureFunction, Context } from '@azure/functions';
import { ReceiveMode, ServiceBusClient, ServiceBusMessage } from '@azure/service-bus';
import { chunk, compact, filter, flatten } from 'lodash';
import * as apiClient from '../services/api-client';
import {
  AlertTypesEnum,
  IAlertDataWithResults,
  IAlertDTO,
  IFacilityDetails,
  IIdentifiedAlertDataWithResults,
  ResultDataDTO,
} from '../types';
import { getAlertUniqueKey } from '../utils/alerts';
import ServiceBusBuffer from '../utils/service-bus/ServiceBusBuffer';
import { PatientTypeEnum } from './types';
import {
  applyTier1Exception,
  groupOrderedAlertChangesByIdentifiers,
  shouldBeIncludedInSummaryReport,
} from './utils/alerts';
import { computeCallbackTime } from './utils/callback-time/compute-callback-time';
import ResultGroupClassifier from './utils/classification/ResultGroupClassifier';
import { TierResult } from './utils/classification/types';
import { getFacilityTypeValue, getPatientTypeValue } from './utils/enum-mappers';
import { createAlertObjectFromResultItem } from './utils/mapper-ac-alert';
import { computeTags } from './utils/tags';
import { tierClassificationCacheManager } from './utils/TierClassificationCacheManager';

// no more than 60 messages to limit concurrency
const BATCH_SIZE = Math.min(
  process.env.TIER_CLASSIFICATION_SUBSCRIPTION_BATCH_SIZE
    ? +process.env.TIER_CLASSIFICATION_SUBSCRIPTION_BATCH_SIZE
    : 60,
  60,
);

const INVOCATION_LIMIT = process.env.TIER_CLASSIFICATION_INVOCATION_LIMIT
  ? +process.env.TIER_CLASSIFICATION_INVOCATION_LIMIT
  : 1000;
/*
 *
 * those constants define an acceptable level of promise concurrency  :
 * avoid to use promise pool: not well maintained library
 * this is important to limit the performance impact of tier classification by overloading api and DB
 */
const MAX_CLASSIFICATION_PROMISES = 30;
const MAX_ALERT_PROMISES = 3;
const MAX_ALERTS_PAYLOAD_LENGTH = 10;
let serviceBusBuffer: ServiceBusBuffer | null = null; // initialized at each start
const tierClassificationFunction: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();

  if (myTimer.isPastDue) {
    context.log.info('Timer function is running late!');
  }
  context.log.info('TierClassificationByTimer function started!', timeStamp);
  // load cache for the cold start
  await tierClassificationCacheManager.loadCacheData(context, Date.now());
  serviceBusBuffer = serviceBusBuffer ?? new ServiceBusBuffer(context);
  try {
    const sBusClient = ServiceBusClient.createFromConnectionString(process.env.AzureWebJobsServiceBus);
    const subClient = sBusClient.createSubscriptionClient(
      process.env.TIER_CLASSIFICATION_TOPIC,
      process.env.TIER_CLASSIFICATION_SUBSCRIPTION,
    );

    const receiver = subClient.createReceiver(ReceiveMode.receiveAndDelete);
    let messages: ServiceBusMessage[];
    let count = 0;
    let alertsToCreate = [];
    do {
      messages = await receiver.receiveMessages(
        BATCH_SIZE < INVOCATION_LIMIT - count ? BATCH_SIZE : INVOCATION_LIMIT - count,
        15,
      );
      const groupedResultsArr: ResultDataDTO[][] = messages.map((msg) => msg.body);
      // concurently create new alerts and process others maintaining order
      await Promise.all([
        processAlerts(context, alertsToCreate),
        buildAlertFromMessages(context, groupedResultsArr).then((value) => (alertsToCreate = value)),
      ]);
      /*
       * save all pending messages in the service bus queues / topics
       * will create one connection by queue / topic
       */
      await serviceBusBuffer.execute();
      count = count + messages?.length;
      context.log.info(`Invocation message count: ${count}`);
    } while (messages?.length > 0 && count < INVOCATION_LIMIT);
    if (alertsToCreate.length > 0) {
      // remaining alerts to create
      await processAlerts(context, alertsToCreate);
    }
  } catch (e) {
    context.log.error('Error receiving messages: ', e);
  }
  context.log.info('TierClassificationByTimer function completed!', new Date().toISOString());
};

const buildAlertFromMessages = async function (
  context: Context,
  groupedResults: ResultDataDTO[][],
): Promise<IAlertDataWithResults[]> {
  const startTime = Date.now();
  context.log.info(`Generating arrays for grouped results of length ${groupedResults.length}`);

  const alerts: IAlertDataWithResults[] = flatten(
    filter(await generateAlerts(groupedResults, context), (items) => items.length > 0),
  );
  context.log.info(`${groupedResults.length} messages processed in ${Date.now() - startTime} ms`);
  return alerts;
};

const classifySubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
): Promise<IIdentifiedAlertDataWithResults | undefined> => {
  // there are multiple results here only for micro
  const key = getAlertUniqueKey(groupedResults[0]);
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
    serviceBusBuffer.sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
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
    key,
    tier: highestTier.tierLevel,
    tags,
    alertType,
    classificationReason: reasoningSteps.join(' '),
    hlabFacilityNumber: facility.hlabNum,
    hlabFacilityAccountNumber: `${facility.facilityNum}${facility.location}`,
    callBackByTime: await computeCallbackTime(highestTier.tierLevel, patientType, facility, context, key),
  };
  context.log.info('end creating alert object: ', key);
  context.log.info('Sending alert with tier: ', highestTier.tierLevel);

  // Step 4C: apply exceptions for culture results updated after moved to DONE status

  return {
    ...(await applyTier1Exception(alert, patientType, facility)),
    key,
  };
};

const generateAlerts = async (
  groupedResults: ResultDataDTO[][],
  context: Context,
): Promise<IAlertDataWithResults[][]> => {
  const groupedResultsChunks = chunk(groupedResults, MAX_CLASSIFICATION_PROMISES);
  const generatedAlerts: IAlertDataWithResults[][] = [];
  for (const groupedResultsChunk of groupedResultsChunks) {
    // classify by group of 30 maximum to avoid promised resource exhaustion (api and db)
    generatedAlerts.push(
      ...(await Promise.all(
        groupedResultsChunk.map(
          async (results): Promise<IAlertDataWithResults[] | undefined> => {
            const key = getAlertUniqueKey(results[0]);
            context.log.info('[ServiceBus] start Tier Classification function received message', key, results?.length);

            if (!(Array.isArray(results) && results.length > 0)) {
              context.log.error('Given result data is not a valid array.');
              return;
            }

            // Step 1: fetch FacilityInfo from PLAC API
            // If no facility found, skip this test

            const facilityId = results[0].hlabNumber;
            const facilityAccountId = results[0].accountNumber ? results[0].accountNumber : '';

            let facility: IFacilityDetails | undefined;
            let facilityType: number;
            let patientType: number;

            try {
              context.log.info('start getFacilityByHlabNumAndAccountNum: ', key);
              //  we are using promise.all so this does not avoid all duplicated api call
              facility = await apiClient.getFacilityByHlabNumAndAccountNum(facilityId, facilityAccountId);
              context.log.info('end getFacilityByHlabNumAndAccountNum: ', key);
              facilityType = getFacilityTypeValue(facility.intExtStudy as string);
              patientType = getPatientTypeValue(results[0].patientType);
            } catch (e) {
              context.log.error('Error while fetching facility, skipping.', key);
              context.log.error(e.message);
              throw e;
            }

            let alerts: IAlertDataWithResults[];

            if (results[0].testCategory && results[0].testCategory.toLowerCase() === 'micro') {
              alerts = [await classifySubGroup(context, results, facility, facilityType, patientType)];
            } else {
              alerts = await Promise.all(
                results.map((subResult) => {
                  return classifySubGroup(context, [subResult], facility, facilityType, patientType);
                }),
              );
            }

            // Remove all possible undefined entries
            alerts = compact(alerts);

            context.log.info('[ServiceBus] end Tier Classification function completed message', key);
            return alerts;
          },
        ),
      )),
    );
  }
  return generatedAlerts;
};

const generateReports = (alert: IAlertDTO, hlabNum: string, patientType: number, context: Context): void => {
  const hasValidTiers = alert.tier === 1 || alert.tier === 2;
  if (patientType !== PatientTypeEnum.SF && hasValidTiers) {
    context.log.info(`Send alert: ${alert.id} to IMMEDIATE_REPORT_QUEUE`);
    serviceBusBuffer.sendToServiceBusQueue(process.env.IMMEDIATE_REPORT_QUEUE, {
      id: alert.id,
      hlabNum,
    });
  }

  if (shouldBeIncludedInSummaryReport(alert, patientType)) {
    context.log.info(`Send alert: ${alert.id} to REPORT_SUMMARY_QUEUE`);
    serviceBusBuffer.sendToServiceBusQueue(process.env.REPORT_SUMMARY_QUEUE, {
      id: alert.id,
      hlabNum,
    });
  }
};

/**
 * create the alerts and their tets result in the api
 * @param context
 * @param alerts the alerts to be cerated
 */
const processAlerts = async (context: Context, alerts: IIdentifiedAlertDataWithResults[]): Promise<void> => {
  let testResultTotalTime = 0;
  let alertTotalTime = 0;
  let totalTestResults = 0;
  context.log.info(`Processing alerts of length ${alerts.length}`);

  if (!alerts.length) {
    context.log.warn('No alerts to generate in PLAC DB');
    return;
  } else {
    context.log.info('Num of alerts to generate in PLAC DB', alerts.length);
  }

  try {
    const alertsChronologicalChanges = groupOrderedAlertChangesByIdentifiers(alerts);
    for (const alertsChanges of alertsChronologicalChanges) {
      const groupedAlertChunk = chunk(alertsChanges, MAX_ALERT_PROMISES);
      /*
       *  here we are sending 3 requests maximum concurrently with 20 alert each(maximum 20 because we are reading 60 messages from the queue => 3* 20 = 60)
       *  this allow us to manage correctly worst cases without impacting performances
       *  and avoid to have too much promises running (maximum 3(alerts) * 20(alerts's test results) = 30)
       */
      await Promise.all(
        groupedAlertChunk.map(async (alertChunk) => {
          const alertStartTime = Date.now();
          // Batch create/update alerts
          const savedAlerts = await apiClient.createOrReplaceAlerts(alertChunk);
          alertTotalTime += Date.now() - alertStartTime;

          if (!savedAlerts.length) {
            context.log.warn('No alerts was generated in PLAC DB');
            return;
          }
          const testResultStartTime = Date.now();
          await Promise.all(
            savedAlerts.map(async (alert, index) => {
              // Generate immediate and/or summary pdf reports
              generateReports(alert, alert.hlabFacilityNumber, alert.patientType, context);

              // Find the matched alertPayload to update test results by using unique alert identifiers
              const matchedAlertPayload = alertChunk[index];
              if (!matchedAlertPayload?.testResults?.length) {
                return;
              }

              // Create or Update alert's test results
              totalTestResults += matchedAlertPayload.testResults?.length;
              return apiClient.createOrReplaceTestResults(alert.id, matchedAlertPayload.testResults);
            }),
          );
          testResultTotalTime += Date.now() - testResultStartTime;
        }),
      );
    }
    context.log.info(
      `${alerts.length} alerts processed in ${alertTotalTime} ms and ${totalTestResults} test results in ${testResultTotalTime} m`,
    );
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
