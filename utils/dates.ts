import moment from 'moment-timezone';
import { getSubtractedDateTimeISO } from '../DataImportFunction/utils';

export const getYesterdayISO = (): string => {
  return moment().utc().subtract('1', 'day').startOf('day').toISOString();
};

export const getHubDefaultDateISO = (): string => {
  const hubFetchStartHour = Number(process.env.HUB_FETCH_START_HOUR);

  return hubFetchStartHour && !isNaN(hubFetchStartHour)
    ? getSubtractedDateTimeISO(hubFetchStartHour)
    : getYesterdayISO();
};
