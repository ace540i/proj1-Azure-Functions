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
  currentUTCTime: string,
  currentSpectraCloseTime: string,
  nextSpectraOpenTime: string,
  facility: IFacilityDetails,
): string | null => {
  let callBackByTime;
  let closeTime = null;
  let nextOpenTime = null;

  if (getCloseTime(facility)) {
    closeTime = formatToCurrentDateTime(currentUTCTime, getCloseTime(facility), facility.timeZone);
  }

  if (getNextOpenTime(facility)) {
    nextOpenTime = formatToCurrentDateTime(currentUTCTime, getNextOpenTime(facility), facility.timeZone);
  }

  if (timeCloseProvided(facility)) {
    if (isBeforeCloseTime(currentUTCTime, closeTime)) {
      callBackByTime = isBeforeCloseTime(addFourHours(currentUTCTime), closeTime)
        ? addFourHours(currentUTCTime)
        : closeTime;
    } else {
      if (isBeforeCloseTime(currentUTCTime, currentSpectraCloseTime)) {
        callBackByTime = currentSpectraCloseTime;
      } else {
        callBackByTime = nextOpenTime ? addFourHours(addOneDay(nextOpenTime)) : addFourHours(nextSpectraOpenTime);
      }
    }
  } else {
    if (isBeforeCloseTime(currentUTCTime, currentSpectraCloseTime)) {
      callBackByTime = currentSpectraCloseTime;
    } else {
      callBackByTime = nextOpenTime ? addFourHours(addOneDay(nextOpenTime)) : addFourHours(nextSpectraOpenTime);
    }
  }

  return callBackByTime;
};
