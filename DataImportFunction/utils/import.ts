import { Context } from '@azure/functions';
import { partial } from 'lodash';
import { ResultDataDTO } from '../../types';
import { processNewItemsFromRepository } from '../../services/api-ords';
import { parseResults } from './parse-results';
import loadingRules from '../rules/loading-rules.json';
import { ILoadingRule } from '../types';
import { groupResults } from './group-results';
import { sendBatchToServiceBus, sendCanceledToServiceBus } from '../../utils/serviceBus';
import { logLoadingRulesResults } from '../../TierClassificationFunction/utils/logger';

export const pullAndProcessDataFromRR = async (
  ordsRoute: string,
  startDate: string,
  type: 'covid' | 'non-covid',
  context: Context,
): Promise<void> => {
  try {
    context.log.info('Fetching items updated after: ', startDate);

    await processNewItemsFromRepository<ResultDataDTO>({
      subRoute: ordsRoute,
      fromTime: startDate,
      context,
      callback: (results, context) => sendToServiceBusCallback(results, context, type),
      queryParams: JSON.stringify({
        last_updated_date: { $gte: { $date: startDate } },
      }),
    });
  } catch (e) {
    context.log.error(`Error while fetching data from ORDS with startDate ${startDate}.`);
    context.log.error(e.message);
    throw e;
  }
};

const sendToServiceBusCallback = async (
  results: ResultDataDTO[],
  context: Context,
  type: 'covid' | 'non-covid',
): Promise<void> => {
  context.log.info('Found following number of test results: ', results.length);

  for (const result of results) {
    context.log.info(`Fetched requisitionId ${result.requisitionId} with order test code ${result.orderTestCode}`);
  }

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

  context.log.info('Found following number of canceled results: ', groupedCanceledTests.length);
  context.log.info('Found following number of eligible results: ', groupedEligibleTests.length);
  context.log.info('Found following number of non-eligible results: ', groupedNonEligibleTests.length);
  context.log.info('Found following number of corrected results: ', groupedCorrectedResults.length);

  logLoadingRulesResults(context, groupedCanceledTests, groupedEligibleTests, groupedNonEligibleTests);

  // Step 4 : send all tests to Azure Service Bus, starting with eligible tests

  await Promise.all([
    sendBatchToServiceBus(groupedEligibleTests, process.env.TIER_CLASSIFICATION_TOPIC),
    sendBatchToServiceBus(groupedNonEligibleTests, process.env.NON_ELIGIBLE_TEST_TOPIC),
    sendCanceledToServiceBus(groupedCanceledTests, type),
    sendBatchToServiceBus(specimenConditions, process.env.SPECIMEN_CONDITION_TOPIC),
    sendBatchToServiceBus(groupedCorrectedResults, process.env.CORRECTED_RESULT_TOPIC),
  ]);
};
