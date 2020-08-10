import moment from 'moment-timezone';

export const getLastRunTimeUTC = (lastExecutionTime: string | null, frequencyInMinutes = 5) => {
  const m = lastExecutionTime ? moment(lastExecutionTime) : moment().subtract(frequencyInMinutes, 'minutes');
  return m.utc().seconds(0).milliseconds(0).format('YYYY-MM-DD HH:mm:ss');
};
