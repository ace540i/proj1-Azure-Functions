import { AzureFunction, Context } from '@azure/functions';
import { getStartDateTime } from './utils';
import { pullAndProcessDataFromORDS } from './utils/import';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  const computedStartTime = await getStartDateTime();

  await pullAndProcessDataFromORDS(process.env.ORDS_ALERT_CALL_DATA_ENDPOINT, computedStartTime, 'non-covid', context);
};

export default dataImporter;
