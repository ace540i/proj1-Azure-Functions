import moment from 'moment-timezone';
import { HubDataImportParamsEnum } from '../types';
import { getHubDataImportParamByType } from '../services/api-client';

export const getImportStartDateTime = async (type: HubDataImportParamsEnum): Promise<string> => {
  try {
    const hubDataImportParam = await getHubDataImportParamByType(type);

    if (!hubDataImportParam?.lastUpdatedDate) {
      return getHubDefaultDateISO();
    }

    return formatStartDateTimeISO(moment.utc(hubDataImportParam.lastUpdatedDate).subtract(1, 'minutes').format());
  } catch (e) {
    return getHubDefaultDateISO();
  }
};

export const getHubDefaultDateISO = (): string => {
  const hubFetchStartHour = Number(process.env.HUB_FETCH_START_HOUR);

  return hubFetchStartHour && !isNaN(hubFetchStartHour)
    ? getSubtractedDateTimeISO(hubFetchStartHour)
    : getYesterdayISO();
};

export const getSubtractedDateTimeISO = (frequencyInHours?: number): string => {
  return moment()
    .subtract(frequencyInHours, 'hours')
    .startOf('day')
    .utc()
    .hours(0)
    .seconds(0)
    .milliseconds(0)
    .toISOString();
};

export const getYesterdayISO = (): string => {
  return moment().utc().subtract('1', 'day').startOf('day').toISOString();
};

export const getMostRecentDate = (dateTime1: string | undefined, dateTime2: string | undefined): string => {
  return [dateTime1, dateTime2].reduce((previousValue, currentValue) => {
    if (!previousValue) {
      return currentValue;
    }
    return currentValue && moment(currentValue).isAfter(previousValue) ? currentValue : previousValue;
  });
};

export const formatStartDateTimeISO = (dateTime: string): string => {
  return moment(dateTime).tz('UTC').toISOString();
};
