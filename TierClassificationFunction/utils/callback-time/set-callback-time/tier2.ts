import { IFacilityDetails } from '../../../../types';
import { isBeforeCloseTime, getCloseTime, formatToCurrentDateTime } from '../open-close-time';

export default (
  currentLocalTime: string,
  currentSpectraCloseTime: string,
  nextSpectraCloseTime: string,
  facility: IFacilityDetails,
): string => {
  const closeTime = getCloseTime(facility);
  const closeCurrentTime = closeTime ? formatToCurrentDateTime(currentLocalTime, closeTime, facility.timeZone) : null;

  if (closeCurrentTime) {
    return isBeforeCloseTime(currentLocalTime, closeCurrentTime) ? currentSpectraCloseTime : closeCurrentTime;
  }

  return isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime) ? currentSpectraCloseTime : nextSpectraCloseTime;
};
