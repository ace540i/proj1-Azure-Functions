import moment from 'moment-timezone';

export const getYesterday = (): string => {
  return moment().subtract('1', 'day').startOf('day').format('M/D/YYYY hh:mm:ss.SSSA');
};
