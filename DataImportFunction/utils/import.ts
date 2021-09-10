import { Context } from '@azure/functions';
import { processNewItemsFromRepository } from '../../services/api-ords';
import { logLoadingRulesResults } from '../../TierClassificationFunction/utils/logger';
import { HubDataImportParamsEnum, ResultDataDTO } from '../../types';
import ServiceBusBuffer from '../../utils/service-bus/ServiceBusBuffer';
import loadingRules from '../rules/loading-rules.json';
import { ILoadingRule } from '../types';
import { groupResults } from './group-results';
import { parseResults } from './parse-results';

const DATA_IMPORT_INVOCATION_LIMIT = +process.env.DATA_IMPORT_INVOCATION_LIMIT ?? 5000;
export const pullAndProcessDataFromORDS = async (
  ordsRoute: string,
  importDataType: HubDataImportParamsEnum,
  startDate: string,
  context: Context,
): Promise<void> => {
  try {
    context.log.info('Fetching items updated after: ', startDate);

    await processNewItemsFromRepository<ResultDataDTO>({
      subRoute: ordsRoute,
      context,
      itemCountLimit: DATA_IMPORT_INVOCATION_LIMIT,
      callback: (results, context) => sendToServiceBusCallback(results, context),
      // Query logic implemented below:
      // RELEASE_DATE_TIME>202104150000 and
      // ((
      //   LAST_UPDATE_TIME is NULL and
      //    CREATION_TIME>=to_date('14-JUN-21 9:47:14 AM','DD-MON-YY hh:mi:ssam')
      //  ) or
      //    (NOT LAST_UPDATE_TIME is NULL
      //    and LAST_UPDATE_TIME>=to_date('14-JUN-21 9:47:14 AM','DD-MON-YY hh:mi:ssam')))
      // 2021-06-14T04:00:00.000Z
      queryParams: JSON.stringify({
        release_date_time: {
          $gt: {
            $date: startDate,
          },
        },
        $or: [
          {
            $and: [
              {
                last_updated_date: {
                  $null: null,
                },
              },
              {
                created_date: {
                  $gte: {
                    $date: startDate,
                  },
                },
              },
            ],
          },
          {
            last_updated_date: {
              $gte: {
                $date: startDate,
              },
            },
          },
        ],
      }),
      importDataType,
    });
  } catch (e) {
    context.log.error(`Error while fetching data from ORDS with startDate ${startDate}.`);
    context.log.error(e);
    throw e;
  }
};
let serviceBusBuffer: ServiceBusBuffer | undefined;
export const sendToServiceBusCallback = async (results: ResultDataDTO[], context: Context): Promise<void> => {
  context.log.info('Found following number of test results: ', results.length);
  serviceBusBuffer = serviceBusBuffer ?? new ServiceBusBuffer();
  serviceBusBuffer.context = context;
  for (const result of results) {
    context.log.info(`Fetched requisitionId ${result.requisitionId} with order test code ${result.orderTestCode}`);
  }

  // Step 2 : apply rules to get lists of cancelled, eligible,non-eligible tests and specimen conditions
  context.log.info(`parsing results`);
  const { canceledTests, eligibleTests, nonEligibleTests, specimenConditions, correctedResults } = await parseResults(
    results,
    loadingRules as ILoadingRule[],
  );

  context.log.info('Found following number of canceled results: ', canceledTests.length);
  context.log.info('Found following number of eligible results: ', eligibleTests.length);
  context.log.info('Found following number of non-eligible results: ', nonEligibleTests.length);
  context.log.info('Found following number of corrected results: ', correctedResults.length);
  context.log.info('Found following number of specimen condition results: ', specimenConditions.length);
  context.log.info(
    'Found total number of results: ',
    canceledTests.length +
      eligibleTests.length +
      nonEligibleTests.length +
      correctedResults.length +
      specimenConditions.length,
  );

  // Step 3 : group micro test results together
  context.log.info(`grouping results`);
  const groupedCanceledTests = groupResults(canceledTests);
  const groupedEligibleTests = groupResults(eligibleTests);
  const groupedNonEligibleTests = groupResults(nonEligibleTests);
  const groupedCorrectedResults = groupResults(correctedResults);

  context.log.info('Found following number of grouped canceled results: ', groupedCanceledTests.length);
  context.log.info('Found following number of grouped eligible results: ', groupedEligibleTests.length);
  context.log.info('Found following number of grouped non-eligible results: ', groupedNonEligibleTests.length);
  context.log.info('Found following number of grouped corrected results: ', groupedCorrectedResults.length);

  logLoadingRulesResults(context, groupedCanceledTests, groupedEligibleTests, groupedNonEligibleTests);

  // Step 4 : send all tests to Azure Service Bus, starting with eligible tests

  serviceBusBuffer.sendBatchToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, groupedEligibleTests);
  const groupedNonEligibleTestWithReason = groupedNonEligibleTests.map((nonEligibleTests) => ({
    reason: 'No loading rule for this test',
    resultData: nonEligibleTests,
  }));
  serviceBusBuffer.sendBatchToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, groupedNonEligibleTestWithReason);
  serviceBusBuffer.sendBatchToServiceBusTopic(
    process.env.CANCELED_TEST_TOPIC,
    groupedCanceledTests.map((group) => ({ resultData: group })),
  );
  serviceBusBuffer.sendBatchToServiceBusTopic(process.env.SPECIMEN_CONDITION_TOPIC, specimenConditions);
  serviceBusBuffer.sendBatchToServiceBusTopic(process.env.CORRECTED_RESULT_TOPIC, groupedCorrectedResults);
  await serviceBusBuffer.execute();
};
