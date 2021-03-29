import { IFacilityDetails } from '../../../../types';
import { isBeforeCloseTime, getCloseTime, formatToCurrentDateTime } from '../open-close-time';

export default (
  currentUTCTime: string,
  currentSpectraCloseTime: string,
  nextSpectraCloseTime: string,
  facility: IFacilityDetails,
): string => {
  const closeTime = getCloseTime(facility);
  const closeCurrentTime = closeTime ? formatToCurrentDateTime(currentUTCTime, closeTime, facility.timeZone) : null;

  if (closeCurrentTime) {
    return isBeforeCloseTime(currentUTCTime, closeCurrentTime) ? currentSpectraCloseTime : closeCurrentTime;
  }

  return isBeforeCloseTime(currentUTCTime, currentSpectraCloseTime) ? currentSpectraCloseTime : nextSpectraCloseTime;
};
