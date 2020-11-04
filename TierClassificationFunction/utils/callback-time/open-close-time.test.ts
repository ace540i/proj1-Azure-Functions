import moment from 'moment';
import {
  getCloseTime,
  getNextOpenTime,
  getOpenTime,
  isBeforeCloseTime,
  timeCloseProvided,
  timeOpenProvided,
} from './open-close-time';
import * as callBackTimeUtils from './utils';
import { facility } from './set-callback-time-test/alert-facility-test';
import { IFacilityDetails } from '../../../types/IFacilityDetails';

describe('TierClassification - CallBackTime - open-close-time', () => {
  describe('Method: isBeforeCloseTime()', () => {
    it('should return true if the date is equal the other date', () => {
      const currentDate = moment().format('YYYY-MM-DD HH:mm:ss');
      const other = moment().format('YYYY-MM-DD HH:mm:ss');
      const output = isBeforeCloseTime(currentDate, other);
      expect(output).toBe(true);
    });

    it('should return true if the date is before the other date', () => {
      const currentDate = moment('2020-10-10').format('YYYY-MM-DD HH:mm:ss');
      const other = moment('2020-11-10').format('YYYY-MM-DD HH:mm:ss');
      const output = isBeforeCloseTime(currentDate, other);
      expect(output).toBe(true);
    });

    it('should return false if the date is after the other date', () => {
      const currentDate = moment('2020-11-10').format('YYYY-MM-DD HH:mm:ss');
      const other = moment('2020-10-10').format('YYYY-MM-DD HH:mm:ss');
      const output = isBeforeCloseTime(currentDate, other);
      expect(output).toBe(false);
    });
  });

  describe('Method: timeCloseProvided()', () => {
    it("should return false if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = timeCloseProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return false if the close time is not provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Sunday';
      });

      const output = timeCloseProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return true if the close time is provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = timeCloseProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(true);
    });
  });

  describe('Method: getCloseTime()', () => {
    it("should return null if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = getCloseTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(null);
    });

    it('should return the close time', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = getCloseTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.closeTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });
  });

  describe('Method: timeOpenProvided()', () => {
    it("should return false if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = timeOpenProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return false if the open time is not provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Sunday';
      });

      const output = timeOpenProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(false);
    });

    it('should return true if the open time is provided', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = timeOpenProvided(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(true);
    });
  });

  describe('Method: getOpenTime()', () => {
    it("should return null if the day doesn't exist", () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'error';
      });

      const output = getOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(null);
    });

    it('should return the open time', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = getOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });
  });

  describe('Method: getNextOpenTime()', () => {
    it('should return openTimeTTHS if we are on Monday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Monday';
      });

      const output = getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeTTHS.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });

    it('should return openTimeTTHS if we are on Wednesday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Wednesday';
      });

      const output = getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeTTHS.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });

    it('should return openTimeSat if we are on Friday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Friday';
      });

      const output = getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeSat.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });

    it('should return openTimeMWF if we are on Tuesday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Tuesday';
      });

      const output = getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });

    it('should return openTimeMWF if we are on Thursday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Thursday';
      });

      const output = getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });

    it('should return openSun if we are on Saturday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Saturday';
      });
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.openSun = cloneFacility.openTimeMWF;

      const output = getNextOpenTime(cloneFacility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(cloneFacility.openSun.toString(), 'YYYY-MM-DD HH:mm:ss', cloneFacility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });

    it('should return openTimeMWF if we are on Sunday', () => {
      const spy = jest.spyOn(callBackTimeUtils, 'getDay').mockImplementation(() => {
        return 'Sunday';
      });

      const output = getNextOpenTime(facility);
      expect(spy).toBeCalled();
      expect(output).toBe(
        moment
          .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
          .utc()
          .format('YYYY-MM-DD HH:mm:ss'),
      );
    });
  });
});
