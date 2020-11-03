import moment from 'moment';

export const getToday = (): number => new Date().getDay();

export const getCurrentTime = (): string => moment().utc().format('YYYY-MM-DD HH:mm:ss');

export const getDay = (): string => {
  const daylist = ['Sunday', 'Monday', 'Tuesday', 'Wednesday ', 'Thursday', 'Friday', 'Saturday'];

  return daylist[getToday()];
};
