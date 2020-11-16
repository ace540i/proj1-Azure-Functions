import axios from 'axios';
import { camelCase, map, mapKeys } from 'lodash';
import { AzureFunction, Context } from '@azure/functions';
import { getCurrentTimeUTC, getLastRunTimeUTC } from '../DataImportFunction/utils';
import { IProblemHubDataDTO } from '../types/ProblemDataDTO';

const fetchNewItemsFromPLRepository = async (fromTime: string): Promise<IProblemHubDataDTO[]> => {
  const { data } = await axios.get(`${process.env.PLAC_PROXY_BASEURL}/problems`, {
    params: {
      startDate: fromTime,
      endDate: getCurrentTimeUTC(),
    },
    headers: {
      AUTH_API_KEY: process.env.PLAC_PROXY_AUTH_KEY,
    },
  });

  const problems = map(data, (item) => {
    return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
  });

  return problems as IProblemHubDataDTO[];
};

const problemLogDataImporter: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeUTC(userDefinedStartTime || lastRunTime);

  // First step: get last updated items from RR oracle DB

  context.log('Fetching items updated after: ', lastRunTimeInUTC);
  const problems = await fetchNewItemsFromPLRepository(lastRunTimeInUTC);

  context.log('Found following number of problem logs: ', problems.length);

  // Step 2 : fetch all problem types lookup from plac.api

  // Step 3 : classify problems by eligible or non-eligible (loop)

  // Step 4 : send to service bus topic
  // sendToServiceBus(eligibleProblem, process.env.ELIGIBLE_PROBLEM_TOPIC),
  // sendToServiceBus(nonEligibleProblem, process.env.NON_ELIGIBLE_PROBLEM_TOPIC),
};

export default problemLogDataImporter;
