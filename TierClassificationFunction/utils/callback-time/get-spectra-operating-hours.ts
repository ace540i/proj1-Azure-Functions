import moment from 'moment';
import { Context } from '@azure/functions';
import { cloneDeep } from 'lodash';
import { IOperatingHoursDTO } from '../../../types';
import { fetchCSOperatingHours } from '../../../services/api-client';
import { addOneDay, convertLocalDateAndTimeToUTC, convertUTCDateAndTimeToLocalTime, getCurrentTimeUTC } from './utils';
import { SPECTRA_DEFAULT_TIMEZONE } from './default-timezone';
import { cache } from '../cache';
const SPECTRA_HOURS_CACHE_PREFIX = 'spectra-hours';
export interface SpectraOpeningHours {
  currentCloseTime: string;
  nextOpenTime: string;
  nextCloseTime: string;
}
export const getSpectraOperatingHours = async (context?: Context, key?: number): Promise<SpectraOpeningHours> => {
  const today = getCurrentTimeUTC();
  const tomorrow = addOneDay(getCurrentTimeUTC());
  const todayDate = moment(today).format('YYYY-MM-DD');
  const cacheKey = `${SPECTRA_HOURS_CACHE_PREFIX}-${todayDate}`; // with that the cache changes with the day
  const cacheValue = cache.get<SpectraOpeningHours>(cacheKey);
  if (cacheValue) {
    return cacheValue;
  }
  context?.log.info('start getSpectraOperatingHours/fetchCSOperatingHours for today: ', key);
  const currentSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(today);
  context?.log.info('end getSpectraOperatingHours/fetchCSOperatingHours for today: ', key);

  context?.log.info('start getSpectraOperatingHours/fetchCSOperatingHours for tomorrow: ', key);
  const nextSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(tomorrow);
  context?.log.info('end getSpectraOperatingHours/fetchCSOperatingHours for tomorrow: ', key);

  // set current Spectra Close Time
  const currentLocalSpectraCloseTime = convertUTCDateAndTimeToLocalTime(
    cloneDeep(today),
    currentSpectraHours.closeTime,
    SPECTRA_DEFAULT_TIMEZONE,
  );
  const currentUTCSpectraCloseTime = convertLocalDateAndTimeToUTC(
    cloneDeep(today),
    currentLocalSpectraCloseTime,
    SPECTRA_DEFAULT_TIMEZONE,
  );

  // set next Spectra Open Time
  const nextLocalSpectraOpenTime = convertUTCDateAndTimeToLocalTime(
    cloneDeep(tomorrow),
    nextSpectraHours.openTime,
    SPECTRA_DEFAULT_TIMEZONE,
  );
  const nextUTCSpectraOpenTime = convertLocalDateAndTimeToUTC(
    cloneDeep(tomorrow),
    nextLocalSpectraOpenTime,
    SPECTRA_DEFAULT_TIMEZONE,
  );

  // set next Spectra Close Time
  const nextLocalSpectraCloseTime = convertUTCDateAndTimeToLocalTime(
    cloneDeep(tomorrow),
    nextSpectraHours.closeTime,
    SPECTRA_DEFAULT_TIMEZONE,
  );
  const nextUTCSpectraCloseTime = convertLocalDateAndTimeToUTC(
    cloneDeep(tomorrow),
    nextLocalSpectraCloseTime,
    SPECTRA_DEFAULT_TIMEZONE,
  );
  const currentSpectraOpeningHours: SpectraOpeningHours = {
    currentCloseTime: currentUTCSpectraCloseTime,
    nextOpenTime: nextUTCSpectraOpenTime,
    nextCloseTime: nextUTCSpectraCloseTime,
  };
  return currentSpectraOpeningHours;
};
