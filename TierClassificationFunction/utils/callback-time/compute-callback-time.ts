import { IFacilityDetails } from '../../../types/IFacilityDetails';
import { setDefaultTimeZoneIfEmpty } from './default-timezone';
import { getTier } from './get-tier';
import { getCurrentTimeUTC, convertUTCToLocalTime, convertLocalTimeToUTC } from './utils';
import conditionTier1 from './set-callback-time/tier1';
import conditionTier2 from './set-callback-time/tier2';
import conditionTierAki from './set-callback-time/tierAki';
import { getSpectraOperatingHours } from './get-spectra-operating-hours';

export const computeCallbackTime = async (
  tier: number,
  patientType: number,
  facility: IFacilityDetails,
): Promise<string | null> => {
  facility.timeZone = setDefaultTimeZoneIfEmpty(facility);

  const currentTimeUTC = getCurrentTimeUTC();
  const currentLocalTime = convertUTCToLocalTime(currentTimeUTC, facility.timeZone);
  const spectraLocalOperatingHours = await getSpectraOperatingHours();

  let callBackTime;

  switch (getTier(tier, patientType)) {
    case '1':
      callBackTime = conditionTier1(
        currentLocalTime,
        spectraLocalOperatingHours.currentCloseTime,
        spectraLocalOperatingHours.nextCloseTime,
        spectraLocalOperatingHours.nextOpenTime,
        facility,
      );
      break;
    case '2':
      callBackTime = conditionTier2(
        currentLocalTime,
        spectraLocalOperatingHours.currentCloseTime,
        spectraLocalOperatingHours.nextCloseTime,
        facility,
      );
      break;
    case 'aki':
      callBackTime = conditionTierAki(
        currentLocalTime,
        spectraLocalOperatingHours.currentCloseTime,
        spectraLocalOperatingHours.nextCloseTime,
        spectraLocalOperatingHours.nextOpenTime,
        facility,
      );
      break;
    default:
      callBackTime = null;
  }

  return callBackTime ? convertLocalTimeToUTC(callBackTime, facility.timeZone) : callBackTime;
};
