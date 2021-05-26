import { AzureFunction, Context } from '@azure/functions';
import { getStartDateTime } from './utils';
import { pullAndProcessDataFromRR } from './utils/import';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  const computedStartTime = await getStartDateTime();

  await pullAndProcessDataFromRR('alert_call_data', computedStartTime, 'non-covid', context);
};

export default dataImporter;
