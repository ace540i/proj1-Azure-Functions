import moment from 'moment-timezone';

export const getYesterdayISO = (): string => {
  return moment().utc().subtract('1', 'day').startOf('day').toISOString();
};
