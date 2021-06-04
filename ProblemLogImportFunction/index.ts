import { AzureFunction, Context } from '@azure/functions';
import { IProblemHubDataDTO, ORDSRouteEnum } from '../types';
import { getLastUpdatedProblem } from '../services/api-client';
import { processNewItemsFromRepository } from '../services/api-ords';
import { getHubDefaultDateISO } from '../utils/dates';
import { formatStartDateTimeISO } from '../DataImportFunction/utils';
import { sendToServiceBusCallback } from './utils/import';

const problemLogDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  try {
    const problem = await getLastUpdatedProblem();
    const computedStartTime = !problem ? getHubDefaultDateISO() : formatStartDateTimeISO(problem.hubLastUpdateTime);

    context.log.info('Fetching items updated after: ', computedStartTime);
    // Step 1 : get last updated items from RR oracle DB

    await processNewItemsFromRepository<IProblemHubDataDTO>({
      subRoute: ORDSRouteEnum.PROBLEM_LOG_DATA,
      callback: sendToServiceBusCallback,
      context,
      queryParams: JSON.stringify({
        last_updated_date: { $gte: { $date: computedStartTime } },
      }),
    });
  } catch (e) {
    context.log.error(`Error while fetching problem from ORDS or sending data to PLAC.`);
    context.log.error(e.message);
    throw e;
  }
};

export default problemLogDataImporter;
