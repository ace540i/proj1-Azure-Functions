import moment from 'moment';
import { cloneDeep } from 'lodash';
import { IOperatingHoursDTO } from '../../../types';
import { fetchCSOperatingHours } from '../../../services/api-client';
import { addOneDay, convertUTCToLocalTime, formatMoment, getCurrentTimeUTC } from './utils';
import { SPECTRA_DEFAULT_TIMEZONE } from './default-timezone';

export const getSpectraOperatingHours = async (): Promise<{
  currentCloseTime: string;
  nextOpenTime: string;
  nextCloseTime: string;
}> => {
  const today = getCurrentTimeUTC();
  const tomorrow = addOneDay(getCurrentTimeUTC());

  const currentSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(today);
  const nextSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(tomorrow);

  const currentSpectraCloseTime = convertUTCToLocalTime(currentSpectraHours.closeTime, SPECTRA_DEFAULT_TIMEZONE);
  const nextSpectraCloseTime = convertUTCToLocalTime(nextSpectraHours.closeTime, SPECTRA_DEFAULT_TIMEZONE);
  const nextSpectraOpenTime = convertUTCToLocalTime(nextSpectraHours.openTime, SPECTRA_DEFAULT_TIMEZONE);

  const currentLocalSpectraCloseTime = formatMoment(
    moment.utc(cloneDeep(today)).set({
      hour: moment(currentSpectraCloseTime).get('hour'),
      minute: moment(currentSpectraCloseTime).get('minute'),
      second: 0,
    }),
  );

  const nextLocalSpectraCloseTime = formatMoment(
    moment.utc(cloneDeep(tomorrow)).set({
      hour: moment(nextSpectraCloseTime).get('hour'),
      minute: moment(nextSpectraCloseTime).get('minute'),
      second: 0,
    }),
  );

  const nextLocalSpectraOpenTime = formatMoment(
    moment.utc(cloneDeep(tomorrow)).set({
      hour: moment(nextSpectraOpenTime).get('hour'),
      minute: moment(nextSpectraOpenTime).get('minute'),
      second: 0,
    }),
  );

  return {
    currentCloseTime: currentLocalSpectraCloseTime,
    nextOpenTime: nextLocalSpectraOpenTime,
    nextCloseTime: nextLocalSpectraCloseTime,
  };
};
