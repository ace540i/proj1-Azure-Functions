import moment from 'moment-timezone';

const dateFormat = 'YYYY-MM-DD HH:mm:ss';

export const getToday = (): number => new Date().getDay();

export const getServerTimeZone = (): string => moment.tz.guess();

export const getCurrentTimeUTC = (): string => formatMoment(moment.utc(moment().tz(getServerTimeZone()).utc()));

export const convertUTCToLocalTime = (utcTime: string, timeZone: string): string =>
  formatMoment(moment(utcTime).tz(timeZone));

export const convertLocalTimeToUTC = (localTime: string, timeZone: string): string =>
  formatMoment(moment.utc(moment.tz(localTime, dateFormat, timeZone)));

export const isBeforeTenAndHalfPm = (currentTime: string): boolean =>
  moment(moment(currentTime).format('HH:mm').toString(), 'HH:mm') <= moment('22:30:00', 'HH:mm');

export const getDay = (): string => {
  const daylist = ['Sunday', 'Monday', 'Tuesday', 'Wednesday ', 'Thursday', 'Friday', 'Saturday'];

  return daylist[getToday()];
};

export const formatToTenAndHalfPm = (currentLocalTime: string): string =>
  formatMoment(moment(`${moment(currentLocalTime).format('YYYY-MM-DD')} 22:30:00`));

export const formatMoment = (momentDateTime: moment.Moment): string => momentDateTime.format(dateFormat);

export const addOneHour = (dateTime: string): string => formatMoment(moment(dateTime).add(1, 'hours'));

export const addFourHours = (dateTime: string): string => formatMoment(moment(dateTime).add(4, 'hours'));

export const addOneDay = (dateTime: string): string => formatMoment(moment(dateTime).add(1, 'days'));
