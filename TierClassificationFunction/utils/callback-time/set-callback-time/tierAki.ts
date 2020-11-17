import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import {
  timeCloseProvided,
  isBeforeCloseTime,
  getCloseTime,
  getNextOpenTime,
  formatToCurrentDateTime,
} from '../open-close-time';
import { addFourHours, addOneDay, formatToTenAndHalfPm, isBeforeTenAndHalfPm } from '../utils';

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
      if (isBeforeCloseTime(addFourHours(currentLocalTime), closeTime)) {
        callBackByTime = addFourHours(currentLocalTime);
      } else {
        callBackByTime = closeTime;
      }
    } else {
      if (isBeforeTenAndHalfPm(currentLocalTime)) {
        callBackByTime = formatToTenAndHalfPm(currentLocalTime);
      } else {
        if (nextOpenTime) {
          callBackByTime = addFourHours(addOneDay(nextOpenTime));
        }
      }
    }
  } else {
    if (isBeforeTenAndHalfPm(currentLocalTime)) {
      callBackByTime = formatToTenAndHalfPm(currentLocalTime);
    } else {
      if (nextOpenTime) {
        callBackByTime = addFourHours(addOneDay(nextOpenTime));
      }
    }
  }

  return callBackByTime;
};
