import { AzureFunction, Context } from '@azure/functions';
import { getClient, mapResults } from './services/oracle';
import { getLastRunTimeUTC } from './utils';
import { GroupedResultData, ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { parseResults } from './utils/parse-results';
import loadingRules from './rules/loading-rules.json';
import { ILoadingRule } from './types';
import { groupResults } from './utils/group-results';
import { INonEligibleMessage } from '../types/INonEligibleMessage';

const fetchNewItemsFromResultRepository = async (fromTime: string): Promise<ResultDataDTO[]> => {
  const oracleClient = await getClient();
  const queryResult = await oracleClient.execute(
    `SELECT * FROM RESULT_REPUSER.NSRC_ALERT_CALL WHERE LAST_UPDATE_TIME >= TO_DATE('${fromTime}', 'YYYY-MM-DD HH24:MI:SS') AND ETL IS NULL ORDER BY LAST_UPDATE_TIME ASC`,
  );

  return mapResults<ResultDataDTO>(queryResult);
};

const dataImporter: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeUTC(lastRunTime);

  // First step: get last updated items from RR oracle DB

  context.log('Fetching items updated after: ', lastRunTimeInUTC);
  const results = await fetchNewItemsFromResultRepository(lastRunTimeInUTC);

  // Step 2 : apply rules to get lists of cancelled, eligible and non eligible tests

  const { canceledTests, eligibleTests, nonEligibleTests } = await parseResults(
    results,
    loadingRules as ILoadingRule[],
  );

  // Step 3 : group micro test results together

  const groupedCanceledTests = groupResults(canceledTests);
  const groupedEligibleTests = groupResults(eligibleTests);
  const groupedNonEligibleTests = groupResults(nonEligibleTests);

  // Step 4 : send all tests to Azure Service Bus, starting with eligible tests

  await Promise.all([
    sendBatchToServiceBus(groupedEligibleTests, process.env.TIER_CLASSIFICATION_TOPIC),
    sendBatchToServiceBus(groupedNonEligibleTests, process.env.NON_ELIGIBLE_TEST_TOPIC),
    sendBatchToServiceBus(groupedCanceledTests, process.env.CANCELED_TEST_TOPIC),
  ]);
};

const sendBatchToServiceBus = async (groupedResults: GroupedResultData, topic: string): Promise<void[]> => {
  const promises = [];

  for (const group of groupedResults) {
    if (topic === process.env.NON_ELIGIBLE_TEST_TOPIC) {
      const nonEligibleMessage: INonEligibleMessage = { reason: 'No loading rule for this test', resultData: group };
      promises.push(sendToServiceBusTopic(topic, nonEligibleMessage));
    } else {
      promises.push(sendToServiceBusTopic(topic, group));
    }
  }

  return Promise.all(promises);
};

export default dataImporter;
