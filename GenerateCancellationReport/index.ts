import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import { getStartDate, processFacilityGroup } from './utils';
import { HLabCancelData } from '../types';
import { fetchNewItemsFromRepository } from '../services/api-ords';

const generateCancellationReport: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function GenerateCancellationReport at:', timeStamp);

  const fromTime = getStartDate();
  context.log.info('Fetching cancellation data using start date: ', fromTime);

  const hlabCancelDataItems: HLabCancelData[] = await fetchNewItemsFromRepository<HLabCancelData>({
    subRoute: 'hlab_cancel_data',
    fromTime,
    context,
    queryParams: JSON.stringify({
      queue_name: { $eq: 'RPT' },
      last_updated_date: { $gte: { $date: fromTime } },
    }),
  });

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
