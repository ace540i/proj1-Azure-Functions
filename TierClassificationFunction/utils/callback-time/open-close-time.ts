import moment from 'moment-timezone';
import { IFacilityDetails } from '../../../types';
import { convertLocalTimeToUTC, formatMoment, getDay } from './utils';

export const formatToCurrentDateTime = (date: string, time: string): string =>
  formatMoment(moment(`${moment(date).format('YYYY-MM-DD')} ${moment(time).format('HH:mm:ss')}`));

export const getCloseTime = (facility: IFacilityDetails): string => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return facility.closeTimeMWF ? convertLocalTimeToUTC(facility.closeTimeMWF, facility.timeZone) : null;
    case 'Tuesday':
    case 'Thursday':
      return facility.closeTimeTTHS ? convertLocalTimeToUTC(facility.closeTimeTTHS, facility.timeZone) : null;
    case 'Saturday':
      return facility.closeTimeSat ? convertLocalTimeToUTC(facility.closeTimeSat, facility.timeZone) : null;
    case 'Sunday':
      return facility.closeSun ? convertLocalTimeToUTC(facility.closeSun, facility.timeZone) : null;
    default:
      return null;
  }
};

export const getOpenTime = (facility: IFacilityDetails): string => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return facility.openTimeMWF ? convertLocalTimeToUTC(facility.openTimeMWF, facility.timeZone) : null;
    case 'Tuesday':
    case 'Thursday':
      return facility.openTimeTTHS ? convertLocalTimeToUTC(facility.openTimeTTHS, facility.timeZone) : null;
    case 'Saturday':
      return facility.openTimeSat ? convertLocalTimeToUTC(facility.openTimeSat, facility.timeZone) : null;
    case 'Sunday':
      return facility.openSun ? convertLocalTimeToUTC(facility.openSun, facility.timeZone) : null;
    default:
      return null;
  }
};

export const getNextOpenTime = (facility: IFacilityDetails): string => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
      return facility.openTimeTTHS ? facility.openTimeTTHS.toString() : null;
    case 'Wednesday':
      return facility.openTimeTTHS ? facility.openTimeTTHS.toString() : null;
    case 'Friday':
      return facility.openTimeSat ? facility.openTimeSat.toString() : null;
    case 'Tuesday':
      return facility.openTimeMWF ? facility.openTimeMWF.toString() : null;
    case 'Thursday':
      return facility.openTimeMWF ? facility.openTimeMWF.toString() : null;
    case 'Saturday':
      return facility.openSun ? facility.openSun.toString() : null;
    case 'Sunday':
      return facility.openTimeMWF ? facility.openTimeMWF.toString() : null;
    default:
      return null;
  }
};

export const timeCloseProvided = (facility: IFacilityDetails): boolean => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return !!facility.closeTimeMWF;
    case 'Tuesday':
    case 'Thursday':
      return !!facility.closeTimeTTHS;
    case 'Saturday':
      return !!facility.closeTimeSat;
    case 'Sunday':
      return !!facility.closeSun;
    default:
      return false;
  }
};

export const timeOpenProvided = (facility: IFacilityDetails): boolean => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return !!facility.openTimeMWF;
    case 'Tuesday':
    case 'Thursday':
      return !!facility.openTimeTTHS;
    case 'Saturday':
      return !!facility.openTimeSat;
    case 'Sunday':
      return !!facility.openSun;
    default:
      return false;
  }
};

export const isBeforeCloseTime = (currentDateTime: string, closeDateTime: string): boolean => {
  return moment(currentDateTime) <= moment(closeDateTime);
};
