import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { timeCloseProvided, isBeforeCloseTime, getCloseTime, formatToCurrentDateTime } from '../open-close-time';
import { formatToTenAndHalfPm } from '../utils';

export default (
  currentLocalTime: string,
  currentSpectraCloseTime: string,
  nextSpectraCloseTime: string,
  facility: IFacilityDetails,
): string | null => {
  let callBackByTime;
  let closeTime = null;

  if (getCloseTime(facility)) {
    closeTime = formatToCurrentDateTime(currentLocalTime, getCloseTime(facility));
  }

  if (timeCloseProvided(facility)) {
    callBackByTime = isBeforeCloseTime(currentLocalTime, closeTime)
      ? formatToTenAndHalfPm(currentLocalTime)
      : closeTime;
  } else {
    callBackByTime = isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime)
      ? currentSpectraCloseTime
      : nextSpectraCloseTime;
  }

  return callBackByTime;
};
