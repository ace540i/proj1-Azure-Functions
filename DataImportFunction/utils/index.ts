import moment from 'moment-timezone';
import { getLastUpdatedTestResult, getLastUpdatedNonEligibleTest } from '../../services/api-client';
import { getYesterday } from '../../utils/dates';

export const getLastRunTimeUTC = (lastExecutionTime: string | null, frequencyInMinutes = 5): string => {
  const m = lastExecutionTime ? moment(lastExecutionTime) : moment().subtract(frequencyInMinutes, 'minutes');
  return m.utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ss.SSSA');
};

export const getCurrentTimeUTC = (): string => {
  return moment().utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ss.SSSA');
};

export const getDateTimeUTC = (date: string): string => {
  return moment(date).utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ss.SSSA');
};

export const getSubtractedDateTimeUTC = (frequencyInHours?: number): string => {
  return moment()
    .subtract(frequencyInHours, 'hours')
    .startOf('day')
    .utc()
    .hours(0)
    .seconds(0)
    .milliseconds(0)
    .format('M/D/YYYY hh:mm:ss.SSSA');
};

export const getStartDateTime = async (): Promise<string> => {
  const hubFetchStartHour = Number(process.env.HUB_FETCH_START_HOUR);
  const defaultDate =
    hubFetchStartHour && !isNaN(hubFetchStartHour) ? getSubtractedDateTimeUTC(hubFetchStartHour) : getYesterday();

  try {
    const [latestTestResult, latestNonEligible] = await Promise.all([
      getLastUpdatedTestResult(),
      getLastUpdatedNonEligibleTest(),
    ]);

    if (!latestTestResult && !latestNonEligible) {
      return defaultDate;
    }

    return formatStartDateTime(
      getMostRecentDate(
        latestTestResult ? latestTestResult.lastUpdateTime : undefined,
        latestNonEligible ? latestNonEligible.lastUpdatedTime : undefined,
      ),
    );
  } catch (e) {
    return defaultDate;
  }
};

export const getMostRecentDate = (dateTime1: string | undefined, dateTime2: string | undefined): string => {
  return [dateTime1, dateTime2].reduce((previousValue, currentValue) => {
    if (!previousValue) {
      return currentValue;
    }
    return currentValue && moment(currentValue).isAfter(previousValue) ? currentValue : previousValue;
  });
};

export const formatStartDateTime = (dateTime: string): string => {
  return moment(dateTime).tz('UTC').format('M/D/YYYY hh:mm:ss.SSSA');
};
