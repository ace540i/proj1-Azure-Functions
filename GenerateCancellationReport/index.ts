import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import { getStartDate, processFacilityGroup } from './utils';
import { HLabCancelData, ORDSRouteEnum } from '../types';
import { processNewItemsFromRepository } from '../services/api-ords';

const generateCancellationReport: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function GenerateCancellationReport at:', timeStamp);

  const fromTime = getStartDate();
  context.log.info('Fetching cancellation data using start date: ', fromTime);

  await processNewItemsFromRepository<HLabCancelData>({
    subRoute: ORDSRouteEnum.HLAB_CANCEL_DATA,
    context,
    callback: sendToServiceBusCallback,
    queryParams: JSON.stringify({
      queue_name: { $eq: 'RPT' },
      last_updated_date: { $gte: { $date: fromTime } },
    }),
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
