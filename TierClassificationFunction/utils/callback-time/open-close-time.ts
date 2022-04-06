import moment from 'moment-timezone';
import { IFacilityDetails } from '../../../types';
import { formatMoment, getDay } from './utils';

export const formatToCurrentDateTime = (date: string, time: string, timeZone: string): string => {
  const momentTime = moment(time);

  return formatMoment(
    moment
      .tz(date, 'YYYY-MM-DD HH:mm:ss Z', timeZone)
      .set({ hour: momentTime.hour(), minutes: momentTime.minutes(), seconds: momentTime.seconds() }),
  );
};

export const getCloseTime = (facility: IFacilityDetails): string => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return facility.closeTimeMWF ? moment(facility.closeTimeMWF).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Tuesday':
    case 'Thursday':
      return facility.closeTimeTTHS ? moment(facility.closeTimeTTHS).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Saturday':
      return facility.closeTimeSat ? moment(facility.closeTimeSat).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Sunday':
      return facility.closeSun ? moment(facility.closeSun).format('YYYY-MM-DD HH:mm:ss') : null;
    default:
      return null;
  }
};

export const getOpenTime = (facility: IFacilityDetails): string => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
    case 'Wednesday':
    case 'Friday':
      return facility.openTimeMWF ? moment(facility.openTimeMWF).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Tuesday':
    case 'Thursday':
      return facility.openTimeTTHS ? moment(facility.openTimeTTHS).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Saturday':
      return facility.openTimeSat ? moment(facility.openTimeSat).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Sunday':
      return facility.openSun ? moment(facility.openSun).format('YYYY-MM-DD HH:mm:ss') : null;
    default:
      return null;
  }
};

export const getNextOpenTime = (facility: IFacilityDetails): string => {
  switch (getDay(facility.timeZone)) {
    case 'Monday':
      return facility.openTimeTTHS ? moment(facility.openTimeTTHS).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Wednesday':
      return facility.openTimeTTHS ? moment(facility.openTimeTTHS).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Friday':
      return facility.openTimeSat ? moment(facility.openTimeSat).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Tuesday':
      return facility.openTimeMWF ? moment(facility.openTimeMWF).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Thursday':
      return facility.openTimeMWF ? moment(facility.openTimeMWF).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Saturday':
      return facility.openSun ? moment(facility.openSun).format('YYYY-MM-DD HH:mm:ss') : null;
    case 'Sunday':
      return facility.openTimeMWF ? moment(facility.openTimeMWF).format('YYYY-MM-DD HH:mm:ss') : null;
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
  return moment.utc(currentDateTime) <= moment.utc(closeDateTime);
};
