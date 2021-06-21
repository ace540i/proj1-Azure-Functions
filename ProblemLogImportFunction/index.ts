import { AzureFunction, Context } from '@azure/functions';
import { HubDataImportParamsEnum, IProblemHubDataDTO } from '../types';
import { processNewItemsFromRepository } from '../services/api-ords';
import { sendToServiceBusCallback } from './utils/import';
import { getImportStartDateTime } from '../utils/dates';

const problemLogDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  try {
    const computedStartTime = await getImportStartDateTime(HubDataImportParamsEnum.ProblemLog);

    context.log.info('Fetching items updated after: ', computedStartTime);
    // Step 1 : get last updated items from RR oracle DB

    await processNewItemsFromRepository<IProblemHubDataDTO>({
      subRoute: process.env.ORDS_PROBLEM_LOG_DATA_ENDPOINT,
      callback: sendToServiceBusCallback,
      context,
      queryParams: JSON.stringify({
        last_updated_date: { $gte: { $date: computedStartTime } },
      }),
      importDataType: HubDataImportParamsEnum.ProblemLog,
    });
  } catch (e) {
    context.log.error(`Error while fetching problem from ORDS or sending data to PLAC.`);
    context.log.error(e.message);
    throw e;
  }
};

export default problemLogDataImporter;
