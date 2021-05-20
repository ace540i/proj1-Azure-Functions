import { AzureFunction, Context } from '@azure/functions';
import { getStartDateTime } from './utils';
import { pullAndProcessDataFromRR } from './utils/import';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  const computedStartTime = await getStartDateTime();

  await pullAndProcessDataFromRR(context, 'alert_call_data', computedStartTime, 'non-covid');
};

export default dataImporter;
