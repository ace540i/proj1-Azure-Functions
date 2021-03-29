import moment from 'moment-timezone';

const dateFormat = 'YYYY-MM-DD HH:mm:ss';

export const getServerTimeZone = (): string => moment.tz.guess();

export const getCurrentLocalTime = (): string => moment.tz(moment(), 'UTC').tz(getServerTimeZone()).format(dateFormat);

export const getCurrentTimeUTC = (): string => formatMoment(moment.utc(moment().tz(getServerTimeZone()).utc()));

export const convertUTCToLocalTime = (utcTime: string, timeZone: string): string =>
  formatMoment(moment.utc(utcTime).tz(timeZone));

export const convertLocalTimeToUTC = (localTime: string, timeZone: string): string =>
  formatMoment(moment.tz(localTime, dateFormat, timeZone).utc());

export const isBeforeTenAndHalfPm = (currentTime: string): boolean =>
  moment(moment(currentTime).format('HH:mm').toString(), 'HH:mm') <= moment('22:30:00', 'HH:mm');

export const getDay = (timeZone: string): string => moment().tz(timeZone).format('dddd');

export const formatToTenAndHalfPm = (currentLocalTime: string, timeZone: string): string =>
  formatMoment(moment.tz(currentLocalTime, 'YYYY-MM-DD', timeZone).set({ hour: 22, minute: 30, second: 0 }));

export const addOneHour = (dateTime: string): string => formatMoment(moment(dateTime).add(1, 'hours'));

export const addFourHours = (dateTime: string): string => formatMoment(moment(dateTime).add(4, 'hours'));

export const addOneDay = (dateTime: string): string => formatMoment(moment(dateTime).add(1, 'days'));

export const formatMoment = (momentDateTime: moment.Moment): string => momentDateTime.toISOString();
