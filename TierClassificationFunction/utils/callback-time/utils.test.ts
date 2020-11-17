import moment from 'moment-timezone';
import * as utils from './utils';

describe('TierClassification - CallBackTime - utils', () => {
  describe('Method: getDay()', () => {
    it('should return the current day', () => {
      const today = new Date().getDay();
      const daylist = ['Sunday', 'Monday', 'Tuesday', 'Wednesday ', 'Thursday', 'Friday', 'Saturday'];
      const output = utils.getDay();
      expect(output).toBe(daylist[today]);
    });
  });

  describe('Method: getServerTimeZone()', () => {
    it('should return the server timezone', () => {
      const output = utils.getServerTimeZone();
      expect(output).toBe(moment.tz.guess());
    });
  });

  describe('Method: getToday()', () => {
    it('should return the number for the day (0 to 6)', () => {
      const output = utils.getToday();
      expect(output).toBe(new Date().getDay());
    });
  });

  describe('Method: getCurrentTimeUTC()', () => {
    it('should return the current datetime in UTC formated like YYYY-MM-DD HH:mm:ss', () => {
      const output = utils.getCurrentTimeUTC();
      expect(output).toBe(moment().utc().format('YYYY-MM-DD HH:mm:ss'));
    });
  });

  describe('Method: convertUTCToLocalTime()', () => {
    it('should convert UTC time to local time', () => {
      const currentDateUTC = moment().utc().format('YYYY-MM-DD HH:mm:ss');
      const output = utils.convertUTCToLocalTime(currentDateUTC, 'America/New_York');
      expect(output).toBe(moment(currentDateUTC).tz('America/New_York').format('YYYY-MM-DD HH:mm:ss'));
    });
  });

  describe('Method: convertLocalTimeToUTC()', () => {
    it('should convert local time to UTC', () => {
      const utc = moment.utc(moment().tz('America/New_York')).format('YYYY-MM-DD HH:mm:ss');
      const localTime = moment().tz('America/New_York').format('YYYY-MM-DD HH:mm:ss');
      const output = utils.convertLocalTimeToUTC(localTime, 'America/New_York');
      expect(output).toBe(utc);
    });
  });

  describe('Method: isBeforeTenAndHalfPm()', () => {
    it('should return true', () => {
      const output = utils.isBeforeTenAndHalfPm('2020-10-12 21:22:00');
      expect(output).toBe(true);
    });

    it('should return false', () => {
      const output = utils.isBeforeTenAndHalfPm('2020-10-12 23:22:00');
      expect(output).toBe(false);
    });
  });

  describe('Method: formatToTenAndHalfPm()', () => {
    it('should format the date to 22:30', () => {
      const output = utils.formatToTenAndHalfPm('2020-12-12 23:30:00');
      expect(output).toBe('2020-12-12 22:30:00');
    });
  });

  describe('Method: formatMoment()', () => {
    it('should return string formated from moment object', () => {
      const output = utils.formatMoment(moment('2020-12-12 12:30:00'));
      expect(output).toBe('2020-12-12 12:30:00');
    });
  });

  describe('Method: addOneHour()', () => {
    it('should add one hour', () => {
      const output = utils.addOneHour('2020-12-12 12:30:00');
      expect(output).toBe('2020-12-12 13:30:00');
    });
  });

  describe('Method: addFourHours()', () => {
    it('should add four hour', () => {
      const output = utils.addFourHours('2020-12-12 12:30:00');
      expect(output).toBe('2020-12-12 16:30:00');
    });
  });

  describe('Method: addOneDay()', () => {
    it('should add one day', () => {
      const output = utils.addOneDay('2020-12-12 12:30:00');
      expect(output).toBe('2020-12-13 12:30:00');
    });
  });
});
