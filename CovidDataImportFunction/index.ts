import { AzureFunction, Context } from '@azure/functions';
import { getDateTimeISO, getStartDateTime } from '../DataImportFunction/utils';
import { pullAndProcessDataFromRR } from '../DataImportFunction/utils/import';

const covidDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function CovidDataImport at:', timeStamp);

  const userDefinedStartTime =
    context.bindingData && context.bindingData.myTimer ? getDateTimeISO(context.bindingData.myTimer) : null;
  const computedStartTime = await getStartDateTime();

  const startDate = userDefinedStartTime || computedStartTime;

  await pullAndProcessDataFromRR('alert_call_data', startDate, 'covid', context);
};

export default covidDataImporter;
