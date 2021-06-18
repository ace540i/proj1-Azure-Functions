import moment from 'moment-timezone';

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
