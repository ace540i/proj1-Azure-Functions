import { find, omit } from 'lodash';
import { AzureFunction, Context } from '@azure/functions';
import { getLastRunTimeUTC } from '../DataImportFunction/utils';
import { IProblemTypeLookup, IProblemHubDataDTO, ProblemTypesValues } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { fetchAllLookupItems } from '../services/api-client';
import { enumValueToIndex } from '../utils/enumArray';
import { fetchNewItemsFromRepository } from '../services/api-proxy';

const problemLogDataImporter: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeUTC(userDefinedStartTime || lastRunTime);

  // Step 1 : get last updated items from RR oracle DB
  let problems: IProblemHubDataDTO[] = [];
  try {
    context.log('Fetching items updated after: ', lastRunTimeInUTC);
    problems = await fetchNewItemsFromRepository<IProblemHubDataDTO>('problems', lastRunTimeInUTC);
  } catch (e) {
    context.log(`Error while fetching problem from the hub proxy server with lastRunTimeInUTC ${lastRunTimeInUTC}.`);
    context.log(e.message);
    throw e;
  }

  context.log('Found following number of problem logs: ', problems.length);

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
