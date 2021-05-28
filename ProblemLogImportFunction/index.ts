import { find, omit } from 'lodash';
import { AzureFunction, Context } from '@azure/functions';
import { IProblemTypeLookup, IProblemHubDataDTO, ProblemTypesValues } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { fetchAllLookupItems, getLastUpdatedProblem } from '../services/api-client';
import { enumValueToIndex } from '../utils/enumArray';
import { fetchNewItemsFromRepository } from '../services/api-ords';
import { getHubDefaultDateISO } from '../utils/dates';
import { formatStartDateTimeISO } from '../DataImportFunction/utils';

const problemLogDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  // Step 1 : get last updated items from RR oracle DB
  let problems: IProblemHubDataDTO[] = [];
  try {
    const problem = await getLastUpdatedProblem();
    const computedStartTime = !problem ? getHubDefaultDateISO() : formatStartDateTimeISO(problem.hubLastUpdateTime);

    context.log.info('Fetching items updated after: ', computedStartTime);
    problems = await fetchNewItemsFromRepository<IProblemHubDataDTO>({
      subRoute: 'problem_log_data',
      context,
      queryParams: JSON.stringify({
        last_updated_date: { $gte: { $date: computedStartTime } },
      }),
    });
  } catch (e) {
    context.log.error(`Error while fetching problem from ORDS.`);
    context.log.error(e.message);
    throw e;
  }

  context.log.info('Found following number of problem logs: ', problems.length);

  // Step 2 : fetch all problem types lookup from plac.api

  const lookupItems: IProblemTypeLookup[] = await fetchAllLookupItems();

  // Step 3 : classify problems by eligible or non-eligible and send to proper service bus
  for (const problem of problems) {
    const lookupItem = find(lookupItems, {
      problemType: enumValueToIndex(ProblemTypesValues, problem.problemTypeCode),
    });

    if (lookupItem) {
      await sendToServiceBusTopic(process.env.ELIGIBLE_PROBLEM_TOPIC, {
        problemItem: problem,
        lookupItem: omit(lookupItem, 'id', 'problemType', 'problemTypeName'),
      });
    } else {
      await sendToServiceBusTopic(process.env.NON_ELIGIBLE_PROBLEM_TOPIC, problem);
    }
  }
};

export default problemLogDataImporter;
