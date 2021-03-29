import { IFacilityDetails } from '../../../../types';
import {
  timeCloseProvided,
  isBeforeCloseTime,
  getCloseTime,
  getNextOpenTime,
  formatToCurrentDateTime,
} from '../open-close-time';
import { addOneDay, addOneHour } from '../utils';

export default (
  currentLocalTime: string,
  currentSpectraCloseTime: string,
  nextSpectraOpenTime: string,
  facility: IFacilityDetails,
): string | null => {
  let callBackByTime;
  let closeTime = null;
  let nextOpenTime = null;

  if (getCloseTime(facility)) {
    closeTime = formatToCurrentDateTime(currentLocalTime, getCloseTime(facility), facility.timeZone);
  }

  if (getNextOpenTime(facility)) {
    nextOpenTime = formatToCurrentDateTime(currentLocalTime, getNextOpenTime(facility), facility.timeZone);
  }

  if (timeCloseProvided(facility)) {
    if (isBeforeCloseTime(currentLocalTime, closeTime)) {
      callBackByTime = isBeforeCloseTime(addOneHour(currentLocalTime), closeTime)
        ? addOneHour(currentLocalTime)
        : closeTime;
    } else {
      callBackByTime = currentSpectraCloseTime;
    }
  } else {
    if (isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime)) {
      callBackByTime = isBeforeCloseTime(addOneHour(currentLocalTime), currentSpectraCloseTime)
        ? addOneHour(currentLocalTime)
        : currentSpectraCloseTime;
    } else {
      callBackByTime = nextOpenTime ? addOneHour(addOneDay(nextOpenTime)) : addOneHour(nextSpectraOpenTime);
    }
  }

  return callBackByTime;
};
