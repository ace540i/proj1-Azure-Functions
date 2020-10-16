import moment from 'moment-timezone';

export const getLastRunTimeUTC = (lastExecutionTime: string | null, frequencyInMinutes = 5): string => {
  const m = lastExecutionTime ? moment(lastExecutionTime) : moment().subtract(frequencyInMinutes, 'minutes');
  return m.utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ssA');
};

export const getCurrentTimeUTC = (): string => {
  return moment().utc().seconds(0).milliseconds(0).format('M/D/YYYY hh:mm:ssA');
};
