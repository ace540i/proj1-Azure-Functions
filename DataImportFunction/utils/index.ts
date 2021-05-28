import moment from 'moment-timezone';
import { getLastUpdatedTestResult, getLastUpdatedNonEligibleTest } from '../../services/api-client';
import { getHubDefaultDateISO } from '../../utils/dates';

export const getLastRunTimeISO = (lastExecutionTime: string | null, frequencyInMinutes = 5): string => {
  const m = lastExecutionTime ? moment(lastExecutionTime) : moment().subtract(frequencyInMinutes, 'minutes');
  return m.utc().seconds(0).milliseconds(0).toISOString();
};

export const getCurrentTimeISO = (): string => {
  return moment().utc().seconds(0).milliseconds(0).toISOString();
};

export const getDateTimeISO = (date: string): string => {
  return moment(date).utc().seconds(0).milliseconds(0).toISOString();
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

export const getStartDateTime = async (): Promise<string> => {
  try {
    const [latestTestResult, latestNonEligible] = await Promise.all([
      getLastUpdatedTestResult(),
      getLastUpdatedNonEligibleTest(),
    ]);

    if (!latestTestResult && !latestNonEligible) {
      return getHubDefaultDateISO();
    }

    return formatStartDateTimeISO(
      getMostRecentDate(
        latestTestResult ? latestTestResult.lastUpdateTime : undefined,
        latestNonEligible ? latestNonEligible.lastUpdatedTime : undefined,
      ),
    );
  } catch (e) {
    return getHubDefaultDateISO();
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

export const formatStartDateTimeISO = (dateTime: string): string => {
  return moment(dateTime).tz('UTC').toISOString();
};
