import { IFacilityDetails } from '../../../../types';
import {
  timeCloseProvided,
  isBeforeCloseTime,
  getCloseTime,
  getNextOpenTime,
  formatToCurrentDateTime,
} from '../open-close-time';
import { addFourHours, addOneDay } from '../utils';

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
      callBackByTime = isBeforeCloseTime(addFourHours(currentLocalTime), closeTime)
        ? addFourHours(currentLocalTime)
        : closeTime;
    } else {
      if (isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime)) {
        callBackByTime = currentSpectraCloseTime;
      } else {
        callBackByTime = nextOpenTime ? addFourHours(addOneDay(nextOpenTime)) : addFourHours(nextSpectraOpenTime);
      }
    }
  } else {
    if (isBeforeCloseTime(currentLocalTime, currentSpectraCloseTime)) {
      callBackByTime = currentSpectraCloseTime;
    } else {
      callBackByTime = nextOpenTime ? addFourHours(addOneDay(nextOpenTime)) : addFourHours(nextSpectraOpenTime);
    }
  }

  return callBackByTime;
};
