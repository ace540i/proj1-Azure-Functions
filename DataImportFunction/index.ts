import { AzureFunction, Context } from '@azure/functions';
import { getStartDateTime } from './utils';
import { pullAndProcessDataFromRR } from './utils/import';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const computedStartTime = await getStartDateTime();

  const startDate = userDefinedStartTime || computedStartTime;

  await pullAndProcessDataFromRR(context, 'testresults', startDate);
};

export default dataImporter;
