import { AzureFunction, Context } from '@azure/functions';
import { GroupedResultData, ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { parseResults } from './utils/parse-results';
import loadingRules from './rules/loading-rules.json';
import { ILoadingRule } from './types';
import { groupResults } from './utils/group-results';
import { fetchNewItemsFromRepository } from '../services/api-proxy';
import { getStartDateTime } from './utils';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const computedStartTime = await getStartDateTime();

  const startDate = userDefinedStartTime || computedStartTime;

  // First step: get last updated items from RR
  let results: ResultDataDTO[] = [];
  try {
    context.log('Fetching items updated after: ', startDate);
    results = await fetchNewItemsFromRepository<ResultDataDTO>('testresults', startDate);

    results = results.filter((result) => {
      return result.etl === null && (result.resultStatus === 'F' || result.resultStatus === 'C');
    });
  } catch (e) {
    context.log(`Error while fetching problem from RR proxy server with startDate ${startDate}.`);
    context.log(e.message);
    throw e;
  }

  context.log('Found following number of test results: ', results.length);

  // Step 2 : apply rules to get lists of cancelled, eligible,non-eligible tests and specimen conditions

  const { canceledTests, eligibleTests, nonEligibleTests, specimenConditions, correctedResults } = await parseResults(
    results,
    loadingRules as ILoadingRule[],
  );

  // Step 3 : group micro test results together

  const groupedCanceledTests = groupResults(canceledTests);
  const groupedEligibleTests = groupResults(eligibleTests);
  const groupedNonEligibleTests = groupResults(nonEligibleTests);
  const groupedCorrectedResults = groupResults(correctedResults);

  context.log('Found following number of canceled results: ', groupedCanceledTests.length);
  context.log('Found following number of eligible results: ', groupedEligibleTests.length);
  context.log('Found following number of non-eligible results: ', groupedNonEligibleTests.length);
  context.log('Found following number of corrected results: ', groupedCorrectedResults.length);

  // Step 4 : send all tests to Azure Service Bus, starting with eligible tests

  await Promise.all([
    sendBatchToServiceBus(groupedEligibleTests, process.env.TIER_CLASSIFICATION_TOPIC),
    sendBatchToServiceBus(groupedNonEligibleTests, process.env.NON_ELIGIBLE_TEST_TOPIC),
    sendBatchToServiceBus(groupedCanceledTests, process.env.CANCELED_TEST_TOPIC),
    sendBatchToServiceBus(specimenConditions, process.env.SPECIMEN_CONDITION_TOPIC),
    sendBatchToServiceBus(groupedCorrectedResults, process.env.CORRECTED_RESULT_TOPIC),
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
