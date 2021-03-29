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
      callBackByTime = isBeforeCloseTime(addOneHour(currentUTCTime), closeTime)
        ? addOneHour(currentUTCTime)
        : closeTime;
    } else {
      callBackByTime = currentSpectraCloseTime;
    }
  } else {
    if (isBeforeCloseTime(currentUTCTime, currentSpectraCloseTime)) {
      callBackByTime = isBeforeCloseTime(addOneHour(currentUTCTime), currentSpectraCloseTime)
        ? addOneHour(currentUTCTime)
        : currentSpectraCloseTime;
    } else {
      callBackByTime = nextOpenTime ? addOneHour(addOneDay(nextOpenTime)) : addOneHour(nextSpectraOpenTime);
    }
  }

  return callBackByTime;
};
