import { AzureFunction, Context } from '@azure/functions';
import { pullAndProcessDataFromORDS } from './utils/import';
import { getImportHubParams } from '../utils/dates';
import { HubDataImportParamsEnum } from '../types';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.verbose('Verbose ----- Executing function DataImport at:', timeStamp);
  context.log.info('Executing function DataImport at:', timeStamp);

  // const hubParams = await getImportHubParams(HubDataImportParamsEnum.AlertCall);

  // await pullAndProcessDataFromORDS(process.env.ORDS_ALERT_CALL_DATA_ENDPOINT, hubParams, context);
};

export default dataImporter;
