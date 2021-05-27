import moment from 'moment-timezone';

export const getYesterdayISO = (): string => {
  return moment().subtract('1', 'day').startOf('day').toISOString();
};
