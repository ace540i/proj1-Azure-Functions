import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import {
  timeCloseProvided,
  isBeforeCloseTime,
  getCloseTime,
  getNextOpenTime,
  formatToCurrentDateTime,
} from '../open-close-time';
import { addOneDay, addOneHour, formatToTenAndHalfPm, isBeforeTenAndHalfPm } from '../utils';

export default (currentLocalTime: string, facility: IFacilityDetails): string | null => {
  let callBackByTime = null;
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
      if (isBeforeCloseTime(addOneHour(currentLocalTime), closeTime)) {
        callBackByTime = addOneHour(currentLocalTime);
      } else {
        callBackByTime = closeTime;
      }
    } else {
      callBackByTime = formatToTenAndHalfPm(currentLocalTime);
    }
  } else {
    if (isBeforeTenAndHalfPm(currentLocalTime)) {
      if (isBeforeTenAndHalfPm(addOneHour(currentLocalTime))) {
        callBackByTime = addOneHour(currentLocalTime);
      } else {
        callBackByTime = formatToTenAndHalfPm(currentLocalTime);
      }
    } else {
      if (nextOpenTime) {
        callBackByTime = addOneHour(addOneDay(nextOpenTime));
      }
    }
  }

  return callBackByTime;
};
