import { AzureFunction, Context } from '@azure/functions';
import { HubDataImportParamsEnum, IProblemHubDataDTO } from '../types';
import { processNewItemsFromRepository } from '../services/api-ords';
import { sendToServiceBusCallback } from './utils/import';
import { getImportHubParams } from '../utils/dates';

const problemLogDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  try {
    const hubDataImportParams = await getImportHubParams(HubDataImportParamsEnum.ProblemLog);

    context.log.info('Fetching items updated after: ', hubDataImportParams.sourceLastUpdatedDate);
    // Step 1 : get last updated items from RR oracle DB

    await processNewItemsFromRepository<IProblemHubDataDTO>({
      subRoute: process.env.ORDS_PROBLEM_LOG_DATA_ENDPOINT,
      callback: sendToServiceBusCallback,
      context,
      hubDataImportParams,
    });
  } catch (e) {
    context.log.error(`Error while fetching problem from ORDS or sending data to PLAC. ${e.message}`);
    throw e;
  }
};

export default problemLogDataImporter;
