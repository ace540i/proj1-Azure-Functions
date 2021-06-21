import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import { processFacilityGroup } from './utils';
import { HLabCancelData, HubDataImportParamsEnum } from '../types';
import { processNewItemsFromRepository } from '../services/api-ords';
import { getImportStartDateTime } from '../utils/dates';

const generateCancellationReport: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function GenerateCancellationReport at:', timeStamp);

  const startTime = await getImportStartDateTime(HubDataImportParamsEnum.Cancellations);
  context.log.info('Fetching cancellation data using start date: ', startTime);

  await processNewItemsFromRepository<HLabCancelData>({
    subRoute: process.env.ORDS_HLAB_CANCEL_DATA_ENDPOINT,
    context,
    callback: sendToServiceBusCallback,
    queryParams: JSON.stringify({
      queue_name: { $eq: 'RPT' },
      last_updated_date: { $gte: { $date: startTime } },
    }),
    importDataType: HubDataImportParamsEnum.Cancellations,
  });
};

const sendToServiceBusCallback = async (hlabCancelDataItems: HLabCancelData[], context: Context): Promise<void> => {
  if (!hlabCancelDataItems || !hlabCancelDataItems.length) {
    context.log.info('No item found.');
    return;
  }

  const cancelDataByFacility = groupBy(hlabCancelDataItems, 'hlabNumber');

  context.log.info(
    `Fetched ${hlabCancelDataItems.length} items in ${Object.keys(cancelDataByFacility).length} facilities.`,
  );

  for (const hlabNumber in cancelDataByFacility) {
    await processFacilityGroup(context, cancelDataByFacility[hlabNumber]);
  }
};

export default generateCancellationReport;
