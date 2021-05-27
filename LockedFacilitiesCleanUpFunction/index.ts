import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment-timezone';
import { getLastRunTimeISO } from '../DataImportFunction/utils';
import { ILockedFacilityDTO } from '../types';
import * as apiClient from '../services/api-client';

const lockedFacilitiesCleanUp: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function LockedFacilitiesCleanUp at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeISO(userDefinedStartTime || lastRunTime);

  try {
    context.log.info('Fetching items updated after: ', lastRunTimeInUTC);
    // Step 1 : get all locked facilities from PLAC DB
    const lockedFacilities: ILockedFacilityDTO[] = await apiClient.fetchAllLockedFacilities();

    for (const lockedFacility of lockedFacilities) {
      const now = moment.utc().toISOString();
      const activeDateTime = moment(lockedFacility.lastActiveDateTime, 'YYYY-MM-DD HH:mm:ss Z');

      // Step 2 : check if locked facility's latest activity date time was updated in the last 5 mins
      if (Math.abs(activeDateTime.diff(now, 'minutes')) < 5) {
        continue;
      }

      // Step 3 : delete expired locked facility
      await apiClient.removeLockedFacilityById(lockedFacility.id);
      context.log.info('Deleted Locked Facility id:', lockedFacility.id);
    }
  } catch (e) {
    context.log.error(
      `Error while executing LockedFacilitiesCleanUp cron job with lastRunTimeInUTC ${lastRunTimeInUTC}.`,
    );
    context.log.error(e.message);
    throw e;
  }
};

export default lockedFacilitiesCleanUp;
