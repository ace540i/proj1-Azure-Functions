import { AzureFunction, Context } from '@azure/functions';
import { getStartDateTime } from './utils';
import { pullAndProcessDataFromORDS } from './utils/import';
import { ORDSRouteEnum } from '../types';

const dataImporter: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function DataImport at:', timeStamp);

  const computedStartTime = await getStartDateTime();

  await pullAndProcessDataFromORDS(ORDSRouteEnum.ALERT_CALL_DATA, computedStartTime, 'non-covid', context);
};

export default dataImporter;
