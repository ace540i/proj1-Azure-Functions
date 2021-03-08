import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import {
  timeCloseProvided,
  isBeforeCloseTime,
  getCloseTime,
  getNextOpenTime,
  formatToCurrentDateTime,
} from '../open-close-time';
import { addOneDay, addOneHour, formatToTenAndHalfPm } from '../utils';

export default (
  currentLocalTime: string,
  currentSpectraCloseTime: string,
  nextSpectraCloseTime: string,
  nextSpectraOpenTime: string,
  facility: IFacilityDetails,
): string | null => {
  let callBackByTime;
  let closeTime = null;
  let nextOpenTime = null;

  if (getCloseTime(facility)) {
    closeTime = formatToCurrentDateTime(currentLocalTime, getCloseTime(facility));
  }

  if (getNextOpenTime(facility)) {
    nextOpenTime = formatToCurrentDateTime(currentLocalTime, getNextOpenTime(facility));
  }

  if (timeCloseProvided(facility)) {
    if (isBeforeCloseTime(currentLocalTime, closeTime)) {
      callBackByTime = isBeforeCloseTime(addOneHour(currentLocalTime), closeTime)
        ? addOneHour(currentLocalTime)
        : closeTime;
    } else {
      callBackByTime = formatToTenAndHalfPm(currentLocalTime);
    }
  } else {
    if (isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime)) {
      callBackByTime = isBeforeCloseTime(addOneHour(currentLocalTime), currentSpectraCloseTime)
        ? addOneHour(currentSpectraCloseTime)
        : currentSpectraCloseTime;
    } else {
      callBackByTime = nextOpenTime ? addOneHour(addOneDay(nextOpenTime)) : addOneHour(nextSpectraOpenTime);
    }
  }

  return callBackByTime;
};
