import { AzureFunction, Context } from '@azure/functions';
import axios from 'axios';
import { map, mapKeys, camelCase } from 'lodash';
import { getCurrentTimeUTC, getLastRunTimeUTC } from './utils';
import { GroupedResultData, ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { parseResults } from './utils/parse-results';
import loadingRules from './rules/loading-rules.json';
import { ILoadingRule } from './types';
import { groupResults } from './utils/group-results';

const fetchNewItemsFromResultRepository = async (fromTime: string): Promise<ResultDataDTO[]> => {
  const { data } = await axios.get(`${process.env.PLAC_PROXY_BASEURL}/test-results`, {
    params: {
      startDate: fromTime,
      endDate: getCurrentTimeUTC(),
    },
    headers: {
      AUTH_API_KEY: process.env.PLAC_PROXY_AUTH_KEY,
    },
  });

  const results = map(data, (item) => {
    return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
  });

  return results as ResultDataDTO[];
};

const dataImporter: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeUTC(userDefinedStartTime || lastRunTime);

  // First step: get last updated items from RR oracle DB

  context.log('Fetching items updated after: ', lastRunTimeInUTC);
  const results = await fetchNewItemsFromResultRepository(lastRunTimeInUTC);

  context.log('Found following number of test results: ', results.length);

  // Step 2 : apply rules to get lists of cancelled, eligible,non-eligible tests and specimen conditions

  const { canceledTests, eligibleTests, nonEligibleTests, specimenConditions } = await parseResults(
    results,
    loadingRules as ILoadingRule[],
  );

  // Step 3 : group micro test results together

  const groupedCanceledTests = groupResults(canceledTests);
  const groupedEligibleTests = groupResults(eligibleTests);
  const groupedNonEligibleTests = groupResults(nonEligibleTests);

  context.log('Found following number of canceled results: ', groupedCanceledTests.length);
  context.log('Found following number of eligible results: ', groupedEligibleTests.length);
  context.log('Found following number of non-eligible results: ', groupedNonEligibleTests.length);

  // Step 4 : send all tests to Azure Service Bus, starting with eligible tests

  await Promise.all([
    sendBatchToServiceBus(groupedEligibleTests, process.env.TIER_CLASSIFICATION_TOPIC),
    sendBatchToServiceBus(groupedNonEligibleTests, process.env.NON_ELIGIBLE_TEST_TOPIC),
    sendBatchToServiceBus(groupedCanceledTests, process.env.CANCELED_TEST_TOPIC),
    sendBatchToServiceBus(specimenConditions, process.env.SPECIMEN_CONDITION_TOPIC),
  ]);
};

const sendBatchToServiceBus = async (
  groupedResults: GroupedResultData | ResultDataDTO[],
  topic: string,
): Promise<void[]> => {
  const promises = [];

  for (const group of groupedResults) {
    if (topic === process.env.NON_ELIGIBLE_TEST_TOPIC) {
      promises.push(
        sendToServiceBusTopic(topic, {
          reason: 'No loading rule for this test',
          resultData: group,
        }),
      );
    } else {
      promises.push(sendToServiceBusTopic(topic, group));
    }
  }

  return Promise.all(promises);
};

export default dataImporter;
