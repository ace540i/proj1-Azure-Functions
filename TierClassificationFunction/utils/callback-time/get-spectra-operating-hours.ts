import moment from 'moment';
import { cloneDeep } from 'lodash';
import { IOperatingHoursDTO } from '../../../types';
import { fetchCSOperatingHours } from '../../../services/api-client';
import { addOneDay, formatMoment, getCurrentTimeUTC } from './utils';

export const getSpectraOperatingHours = async (): Promise<{
  currentCloseTime: string;
  nextOpenTime: string;
  nextCloseTime: string;
}> => {
  const today = getCurrentTimeUTC();
  const tomorrow = addOneDay(getCurrentTimeUTC());

  const currentSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(today);
  const nextSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(tomorrow);

  const currentSpectraCloseTime = currentSpectraHours.closeTime;
  const nextSpectraCloseTime = nextSpectraHours.closeTime;
  const nextSpectraOpenTime = nextSpectraHours.openTime;

  const currentLocalSpectraCloseTime = formatMoment(
    moment.utc(cloneDeep(today)).set({
      hour: moment.utc(currentSpectraCloseTime).get('hour'),
      minute: moment.utc(currentSpectraCloseTime).get('minute'),
      second: 0,
    }),
  );

  const nextLocalSpectraCloseTime = formatMoment(
    moment.utc(cloneDeep(tomorrow)).set({
      hour: moment.utc(nextSpectraCloseTime).get('hour'),
      minute: moment.utc(nextSpectraCloseTime).get('minute'),
      second: 0,
    }),
  );

  const nextLocalSpectraOpenTime = formatMoment(
    moment.utc(cloneDeep(tomorrow)).set({
      hour: moment.utc(nextSpectraOpenTime).get('hour'),
      minute: moment.utc(nextSpectraOpenTime).get('minute'),
      second: 0,
    }),
  );

  return {
    currentCloseTime: currentLocalSpectraCloseTime,
    nextOpenTime: nextLocalSpectraOpenTime,
    nextCloseTime: nextLocalSpectraCloseTime,
  };
};
