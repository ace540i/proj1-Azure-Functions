import moment from 'moment';
import * as openCloseTime from './open-close-time';
import * as callBackTimeUtils from './utils';
import { facility } from './set-callback-time-test/alert-facility-test';
import { IFacilityDetails } from '../../../types';
import { convertLocalTimeToUTC, getCurrentLocalTime, getServerTimeZone } from './utils';

describe('TierClassification - CallBackTime - open-close-time', () => {
  describe('Method: isBeforeCloseTime()', () => {
    it('should return true if the date is equal the other date', () => {
      const currentDate = moment().format('YYYY-MM-DD HH:mm:ss');
      const other = moment().format('YYYY-MM-DD HH:mm:ss');
      const output = openCloseTime.isBeforeCloseTime(currentDate, other);
      expect(output).toBe(true);
    });

    it('should return true if the date is before the other date', () => {
      const currentDate = moment('2020-10-10').format('YYYY-MM-DD HH:mm:ss');
      const other = moment('2020-11-10').format('YYYY-MM-DD HH:mm:ss');
      const output = openCloseTime.isBeforeCloseTime(currentDate, other);
      expect(output).toBe(true);
    });

    it('should return false if the date is after the other date', () => {
      const currentDate = moment('2020-11-10').format('YYYY-MM-DD HH:mm:ss');
      const other = moment('2020-10-10').format('YYYY-MM-DD HH:mm:ss');
      const output = openCloseTime.isBeforeCloseTime(currentDate, other);
      expect(output).toBe(false);
    });
  });

  describe('Method: timeCloseProvided()', () => {
    it("should return false if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = openCloseTime.timeCloseProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return false if the close time is not provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Sunday';
      });

      const output = openCloseTime.timeCloseProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return true if the close time is provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = openCloseTime.timeCloseProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(true);
    });
  });

  describe('Method: getCloseTime()', () => {
    it("should return null if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = openCloseTime.getCloseTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(null);
    });

    it('should return the close time', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = openCloseTime.getCloseTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 23:00:00');
    });
  });

  describe('Method: timeOpenProvided()', () => {
    it("should return false if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = openCloseTime.timeOpenProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return false if the open time is not provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Sunday';
      });

      const output = openCloseTime.timeOpenProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return true if the open time is provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = openCloseTime.timeOpenProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(true);
    });
  });

  describe('Method: getOpenTime()', () => {
    it("should return null if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = openCloseTime.getOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(null);
    });

    it('should return the open time', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = openCloseTime.getOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });
  });

  describe('Method: formatToCurrentDateTime()', () => {
    it('should format the datetime', () => {
      const output = openCloseTime.formatToCurrentDateTime('2020-12-12 23:12:33', '2000-01-01 12:30:00', 'UTC');
      expect(output).toBe('2020-12-12T12:30:00.000Z');
    });
    it('should format the datetime with America/New_York timezone', () => {
      const currentLocalTime = getCurrentLocalTime();
      console.log('----> getServerTimeZone', getServerTimeZone());
      console.log('----> currentLocalTime', currentLocalTime);
      const currentUTCTime = convertLocalTimeToUTC(currentLocalTime, facility.timeZone);
      console.log('----> currentUTCTime', facility.timeZone, currentUTCTime);
      const testing = moment.tz(moment(), 'UTC').tz('Africa/Abidjan').format('YYYY-MM-DD HH:mm:ss');
      console.log('----> africa/abidjan', testing, convertLocalTimeToUTC(testing, facility.timeZone));
      console.log('----> global', moment.tz(moment(), 'UTC').format('YYYY-MM-DD HH:mm:ss'));

      const test = moment('1899-12-30 17:00:00').format('YYYY-MM-DD HH:mm:ss');
      const output = openCloseTime.formatToCurrentDateTime('2021-04-12T17:10:02.591Z', test, 'America/New_York');
      console.log('----> test', test, output);
      expect(output).toBe('2021-04-12T21:00:00.000Z');
    });
  });

  describe('Method: getNextOpenTime()', () => {
    it('should return openTimeTTHS if we are on Monday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = openCloseTime.getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });

    it('should return openTimeTTHS if we are on Wednesday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Wednesday';
      });

      const output = openCloseTime.getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });

    it('should return openTimeSat if we are on Friday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Friday';
      });

      const output = openCloseTime.getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });

    it('should return openTimeMWF if we are on Tuesday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Tuesday';
      });

      const output = openCloseTime.getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });

    it('should return openTimeMWF if we are on Thursday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Thursday';
      });

      const output = openCloseTime.getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });

    it('should return openSun if we are on Saturday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Saturday';
      });
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.openSun = cloneFacility.openTimeMWF;

      const output = openCloseTime.getNextOpenTime(cloneFacility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });

    it('should return openTimeMWF if we are on Sunday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Sunday';
      });

      const output = openCloseTime.getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe('1899-12-30 09:00:00');
    });
  });
});
