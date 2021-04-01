import moment from 'moment-timezone';
import { getLastUpdatedTestResult, getLatestNonEligibleTest } from '../../services/api-client';

export const getLastRunTimeUTC = (lastExecutionTime: string | null, frequencyInMinutes = 5): string => {
  const m = lastExecutionTime ? moment(lastExecutionTime) : moment().subtract(frequencyInMinutes, 'minutes');
  return m.utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ssA');
};

export const getCurrentTimeUTC = (): string => {
  return moment().utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ssA');
};

export const getYesterday = (): string => {
  return moment().subtract('1', 'day').startOf('day').format('M/D/YYYY hh:mm:ssA');
};

export const getStartDateTime = async (): Promise<string> => {
  try {
    const [latestTestResult, latestNonEligible] = await Promise.all([
      getLastUpdatedTestResult(),
      getLatestNonEligibleTest(),
    ]);

    if (!latestTestResult && !latestNonEligible) {
      return getYesterday();
    }

    return formatStartDateTime(
      getMostRecentDate(
        latestTestResult ? latestTestResult.lastUpdateTime : undefined,
        latestNonEligible ? latestNonEligible.timeCreated : undefined,
      ),
    );
  } catch (e) {
    return getYesterday();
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
  return moment(dateTime).tz('UTC').format('M/D/YYYY hh:mm:ssA');
};
