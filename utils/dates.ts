import moment from 'moment-timezone';
import { HubDataImportParamsEnum } from '../types';
import { getHubDataImportParamByType } from '../services/api-client';
import { IHubDataImportParamDTO } from '../types';

export const getImportHubParams = async (type: HubDataImportParamsEnum): Promise<IHubDataImportParamDTO> => {
  try {
    const hubDataImportParam = await getHubDataImportParamByType(type);
    if (!hubDataImportParam?.offSetLastUpdatedDate) {
      return getDefaultHubParams(type);
    }
    hubDataImportParam.sourceLastUpdatedDate = formatStartDateTimeISO(
      moment(hubDataImportParam.sourceLastUpdatedDate).format(),
    );
    hubDataImportParam.offSetLastUpdatedDate = formatStartDateTimeISO(
      moment(hubDataImportParam.offSetLastUpdatedDate).format(),
    );
    return hubDataImportParam;
  } catch (e) {
    return getDefaultHubParams(type);
  }
};

const getDefaultHubParams = (type: HubDataImportParamsEnum): IHubDataImportParamDTO => {
  const defaultDateISO = getHubDefaultDateISO();
  return {
    id: 1,
    importDataType: type,
    sourceLastUpdatedDate: defaultDateISO,
    offSetLastUpdatedDate: defaultDateISO,
    lastOffSet: 0,
  };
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

export const getDateTimeISO = (date: string): string => {
  return moment(date).utc().seconds(0).milliseconds(0).toISOString();
};
