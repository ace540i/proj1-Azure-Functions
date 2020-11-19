import axios from 'axios';
import { camelCase, find, map, mapKeys } from 'lodash';
import { AzureFunction, Context } from '@azure/functions';
import { getCurrentTimeUTC, getLastRunTimeUTC } from '../DataImportFunction/utils';
import { IProblemTypeLookup, IProblemHubDataDTO, IProblemTypeLookupInfo, ProblemTypesValues } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { fetchAllLookupItems } from '../services/api-client';
import { enumValueToIndex } from '../utils/enumArray';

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

  // Step 1 : get last updated items from RR oracle DB

  context.log('Fetching items updated after: ', lastRunTimeInUTC);
  const problems = await fetchNewItemsFromPLRepository(lastRunTimeInUTC);

  context.log('Found following number of problem logs: ', problems.length);

  // Step 2 : fetch all problem types lookup from plac.api

  const lookupItems: IProblemTypeLookup[] = await fetchAllLookupItems();

  // Step 3 : classify problems by eligible or non-eligible and send to proper service bus
  for (const problem of problems) {
    const lookupInfos: IProblemTypeLookupInfo[] = lookupItems.map((item) => ({
      workflowType: item.workflowType,
      initialDepartment: item.initialDepartment,
      initialStatus: item.initialStatus,
    }));

    const lookupInfo = find(lookupInfos, {
      problemType: enumValueToIndex(ProblemTypesValues, problem.problemTypeCode),
    });

    if (lookupInfo) {
      await sendToServiceBusTopic(process.env.ELIGIBLE_PROBLEM_TOPIC, { problemItem: problem, lookupItem: lookupInfo });
    } else {
      await sendToServiceBusTopic(process.env.NON_ELIGIBLE_PROBLEM_TOPIC, problem);
    }
  }
};

export default problemLogDataImporter;
