import { AzureFunction, Context } from '@azure/functions';
import { getDateTimeISO } from './utils';
import { pullAndProcessDataFromORDS } from './utils/import';
import { getImportStartDateTime } from '../utils/dates';
import { HubDataImportParamsEnum } from '../types';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime =
    context.bindingData && context.bindingData.myTimer ? getDateTimeISO(context.bindingData.myTimer) : null;
  const computedStartTime = await getImportStartDateTime(HubDataImportParamsEnum.AlertCall);

  const startDate = userDefinedStartTime || computedStartTime;

  await pullAndProcessDataFromORDS(
    process.env.ORDS_ALERT_CALL_DATA_ENDPOINT,
    HubDataImportParamsEnum.AlertCall,
    startDate,
    context,
  );
};

export default dataImporter;
