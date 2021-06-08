import { AzureFunction, Context } from '@azure/functions';
import { getDateTimeISO, getStartDateTime } from '../DataImportFunction/utils';
import { pullAndProcessDataFromORDS } from '../DataImportFunction/utils/import';

const covidDataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function CovidDataImport at:', timeStamp);

  const userDefinedStartTime =
    context.bindingData && context.bindingData.myTimer ? getDateTimeISO(context.bindingData.myTimer) : null;
  const computedStartTime = await getStartDateTime();

  const startDate = userDefinedStartTime || computedStartTime;

  await pullAndProcessDataFromORDS(process.env.ORDS_ALERT_CALL_DATA_ENDPOINT, startDate, 'covid', context);
};

export default covidDataImporter;
