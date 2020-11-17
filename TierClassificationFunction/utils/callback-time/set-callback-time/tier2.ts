import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { timeCloseProvided, isBeforeCloseTime, getCloseTime, formatToCurrentDateTime } from '../open-close-time';
import { addOneDay, formatToTenAndHalfPm, isBeforeTenAndHalfPm } from '../utils';

export default (currentLocalTime: string, facility: IFacilityDetails): string | null => {
  let callBackByTime = null;
  let closeTime = null;

  if (getCloseTime(facility)) {
    closeTime = formatToCurrentDateTime(currentLocalTime, getCloseTime(facility));
  }

  if (timeCloseProvided(facility)) {
    if (isBeforeCloseTime(currentLocalTime, closeTime)) {
      callBackByTime = formatToTenAndHalfPm(currentLocalTime);
    } else {
      callBackByTime = closeTime;
    }
  } else {
    if (isBeforeTenAndHalfPm(currentLocalTime)) {
      callBackByTime = formatToTenAndHalfPm(currentLocalTime);
    } else {
      callBackByTime = formatToTenAndHalfPm(addOneDay(currentLocalTime));
    }
  }

  return callBackByTime;
};
