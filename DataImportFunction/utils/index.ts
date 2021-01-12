import moment from 'moment-timezone';
import { getLastUpdatedTestResult } from '../../services/api-client';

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
    const result = await getLastUpdatedTestResult();
    return moment(result.lastUpdateTime).tz('UTC').format('M/D/YYYY hh:mm:ssA');
  } catch (e) {
    return getYesterday();
  }
};
