import { IFacilityDetails } from '../../../../types';
import { timeCloseProvided, isBeforeCloseTime, getCloseTime, formatToCurrentDateTime } from '../open-close-time';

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
    callBackByTime = isBeforeCloseTime(currentLocalTime, closeTime) ? currentSpectraCloseTime : closeTime;
  } else {
    callBackByTime = isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime)
      ? currentSpectraCloseTime
      : nextSpectraCloseTime;
  }

  return callBackByTime;
};
