import { Context } from '@azure/functions';
import { IFacilityDetails } from '../../../types';
import { setDefaultTimeZoneIfEmpty } from './default-timezone';
import { getCurrentTimeUTC } from './utils';
import { getTier } from './get-tier';
import conditionTier1 from './set-callback-time/tier1';
import conditionTier2 from './set-callback-time/tier2';
import conditionTierAki from './set-callback-time/tierAki';
import { getSpectraOperatingHours } from './get-spectra-operating-hours';

export const computeCallbackTime = async (
  tier: number,
  patientType: number,
  facility: IFacilityDetails,
  context?: Context,
  key?: string,
): Promise<string | null> => {
  facility.timeZone = setDefaultTimeZoneIfEmpty(facility);

  const currentUTCTime = getCurrentTimeUTC();
  const spectraLocalOperatingHours = await getSpectraOperatingHours(context, key);

  let callBackTime;

  switch (getTier(tier, patientType)) {
    case '1':
      callBackTime = conditionTier1(
        currentUTCTime,
        spectraLocalOperatingHours.currentCloseTime,
        spectraLocalOperatingHours.nextOpenTime,
        facility,
      );
      break;
    case '2':
      callBackTime = conditionTier2(
        currentUTCTime,
        spectraLocalOperatingHours.currentCloseTime,
        spectraLocalOperatingHours.nextCloseTime,
        facility,
      );
      break;
    case 'aki':
      callBackTime = conditionTierAki(
        currentUTCTime,
        spectraLocalOperatingHours.currentCloseTime,
        spectraLocalOperatingHours.nextOpenTime,
        facility,
      );
      break;
    default:
      callBackTime = null;
  }
  return callBackTime;
};
