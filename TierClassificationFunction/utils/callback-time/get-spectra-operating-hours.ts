import { Context } from '@azure/functions';
import { cloneDeep } from 'lodash';
import { fetchCSOperatingHours } from '../../../services/api-client';
import { IOperatingHoursDTO } from '../../../types';
import { tierClassificationCacheManager } from '../TierClassificationCacheManager';
import { SPECTRA_DEFAULT_TIMEZONE } from './default-timezone';
import { addOneDay, convertLocalDateAndTimeToUTC, convertUTCDateAndTimeToLocalTime, getCurrentTimeUTC } from './utils';
export interface SpectraOpeningHours {
  currentCloseTime: string;
  nextOpenTime: string;
  nextCloseTime: string;
}
export const getSpectraOperatingHours = async (context?: Context, key?: string): Promise<SpectraOpeningHours> => {
  const today = getCurrentTimeUTC();
  const tomorrow = addOneDay(getCurrentTimeUTC());
  const cachedValue = tierClassificationCacheManager.getCachedOperatingHours();
  if (cachedValue) {
    return cachedValue;
  }
  context?.log.verbose('start getSpectraOperatingHours/fetchCSOperatingHours for today: ', key);
  const currentSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(today);
  context?.log.verbose('end getSpectraOperatingHours/fetchCSOperatingHours for today: ', key);

  context?.log.verbose('start getSpectraOperatingHours/fetchCSOperatingHours for tomorrow: ', key);
  const nextSpectraHours: IOperatingHoursDTO = await fetchCSOperatingHours(tomorrow);
  context?.log.verbose('end getSpectraOperatingHours/fetchCSOperatingHours for tomorrow: ', key);

  if (!currentSpectraHours || !nextSpectraHours) throw new Error('currentSpectraHours or nextSpectraHours not found');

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
