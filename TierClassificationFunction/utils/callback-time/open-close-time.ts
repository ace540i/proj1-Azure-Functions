import moment from 'moment-timezone';
import { IFacilityDetails } from '../../../types/IFacilityDetails';
import { getCurrentTime, getDay } from './utils';

export const getCloseTime = (facility: IFacilityDetails): string => {
  switch (getDay()) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return facility.closeTimeMWF
        ? moment
            .tz(facility.closeTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Tuesday':
    case 'Thursday':
      return facility.closeTimeTTHS
        ? moment
            .tz(facility.closeTimeTTHS.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Saturday':
      return facility.closeTimeSat
        ? moment
            .tz(facility.closeTimeSat.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Sunday':
      return facility.closeSun
        ? moment
            .tz(facility.closeSun.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    default:
      return null;
  }
};

export const getOpenTime = (facility: IFacilityDetails): string => {
  switch (getDay()) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return facility.openTimeMWF
        ? moment
            .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Tuesday':
    case 'Thursday':
      return facility.openTimeTTHS
        ? moment
            .tz(facility.openTimeTTHS.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Saturday':
      return facility.openTimeSat
        ? moment
            .tz(facility.openTimeSat.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Sunday':
      return facility.openSun
        ? moment
            .tz(facility.openSun.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    default:
      return null;
  }
};

export const getNextOpenTime = (facility: IFacilityDetails): string => {
  switch (getDay()) {
    case 'Monday':
      return facility.openTimeTTHS
        ? moment
            .tz(facility.openTimeTTHS.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Wednesday':
      return facility.openTimeTTHS
        ? moment
            .tz(facility.openTimeTTHS.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Friday':
      return facility.openTimeSat
        ? moment
            .tz(facility.openTimeSat.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Tuesday':
      return facility.openTimeMWF
        ? moment
            .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Thursday':
      return facility.openTimeMWF
        ? moment
            .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Saturday':
      return facility.openSun
        ? moment
            .tz(facility.openSun.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    case 'Sunday':
      return facility.openTimeMWF
        ? moment
            .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss')
        : null;
    default:
      return null;
  }
};

export const timeCloseProvided = (facility: IFacilityDetails): boolean => {
  switch (getDay()) {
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
  switch (getDay()) {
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

export const isBeforeOpenTime = (currentTime: string): boolean => {
  return moment(currentTime) <= moment(`${moment(getCurrentTime()).format('YYYY-MM-DD')} 10:30:00`);
};
