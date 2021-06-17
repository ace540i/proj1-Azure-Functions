import { AzureFunction, Context } from '@azure/functions';
import { getDateTimeISO, getStartDateTime } from './utils';
import { pullAndProcessDataFromORDS } from './utils/import';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime =
    context.bindingData && context.bindingData.myTimer ? getDateTimeISO(context.bindingData.myTimer) : null;
  const computedStartTime = await getStartDateTime();

  const startDate = userDefinedStartTime || computedStartTime;

  await pullAndProcessDataFromORDS(process.env.ORDS_ALERT_CALL_DATA_ENDPOINT, startDate, context);
};

export default dataImporter;
