import moment from 'moment-timezone';
import * as utils from './utils';

describe('TierClassification - CallBackTime - utils', () => {
  describe('Method: getDay()', () => {
    it('should return the current day', () => {
      const output = utils.getDay('America/New_York');
      expect(output).toBe(moment().tz('America/New_York').format('dddd'));
    });
  });

  describe('Method: getServerTimeZone()', () => {
    it('should return the server timezone', () => {
      const output = utils.getServerTimeZone();
      expect(output).toBe(moment.tz.guess());
    });
  });

  describe('Method: getCurrentLocalTime()', () => {
    it('should return the current datetime in local formatted like YYYY-MM-DD HH:mm:ss', () => {
      const output = utils.getCurrentLocalTime();
      expect(output).toBe(moment().format('YYYY-MM-DD HH:mm:ss'));
    });
  });

  describe('Method: getCurrentTimeUTC()', () => {
    it('should return the current datetime in UTC ISO format', () => {
      const output = utils.getCurrentTimeUTC();
      console.log('---- same?', utils.getCurrentTimeUTC());
      expect(moment(output).seconds(0).milliseconds(0).toISOString()).toBe(
        moment().utc().seconds(0).milliseconds(0).toISOString(),
      );
    });
  });

  describe('Method: convertUTCToLocalTime()', () => {
    it('should convert UTC time to local time', () => {
      const currentDateUTC = moment.utc(moment().tz('America/New_York')).format('YYYY-MM-DD HH:mm:ss');
      const output = utils.convertUTCToLocalTime(currentDateUTC, 'America/New_York');
      expect(output).toBe(moment.utc(currentDateUTC).tz('America/New_York').toISOString());
    });
  });

  describe('Method: convertLocalTimeToUTC()', () => {
    it('should convert local time to UTC', () => {
      const utc = moment.utc(moment().tz('America/New_York')).toISOString();
      const localTime = moment().tz('America/New_York').format('YYYY-MM-DD HH:mm:ss');
      const output = utils.convertLocalTimeToUTC(localTime, 'America/New_York');
      expect(moment(output).format('YYYY-MM-DD HH:mm:ss Z')).toBe(moment(utc).format('YYYY-MM-DD HH:mm:ss Z'));
    });
  });

  describe('Method: isBeforeTenAndHalfPm()', () => {
    it('should return true', () => {
      const output = utils.isBeforeTenAndHalfPm('2020-10-12 21:22:00 +00:00');
      expect(output).toBe(true);
    });

    it('should return false', () => {
      const output = utils.isBeforeTenAndHalfPm('2020-10-12 23:22:00');
      expect(output).toBe(false);
    });
  });

  describe('Method: formatToTenAndHalfPm()', () => {
    it('should format the date to 22:30 (03:30 AM UTC)', () => {
      const output = utils.formatToTenAndHalfPm('2020-12-12 23:30:00', 'America/New_York');
      expect(output).toBe('2020-12-13T03:30:00.000Z');
    });
  });

  describe('Method: formatMoment()', () => {
    it('should return string formatted from moment object', () => {
      const output = utils.formatMoment(moment('2020-12-12 12:30:00 +00:00'));
      expect(output).toBe('2020-12-12T12:30:00.000Z');
    });
  });

  describe('Method: addOneHour()', () => {
    it('should add one hour', () => {
      const output = utils.addOneHour('2020-12-12 12:30:00 +00:00');
      expect(output).toBe('2020-12-12T13:30:00.000Z');
    });
  });

  describe('Method: addFourHours()', () => {
    it('should add four hour', () => {
      const output = utils.addFourHours('2020-12-12 12:30:00 +00:00');
      expect(output).toBe('2020-12-12T16:30:00.000Z');
    });
  });

  describe('Method: addOneDay()', () => {
    it('should add one day', () => {
      const output = utils.addOneDay('2020-12-12 12:30:00 +00:00');
      expect(output).toBe('2020-12-13T12:30:00.000Z');
    });
  });

  describe('Method: convertUTCDateAndTimeToLocalTime()', () => {
    it('should return locale date from a utc date and a utc time', () => {
      // Arrange
      const utcDate = '2020-12-12T12:05:00.000Z';
      const utcTime = '1970-01-01T03:30:00.000Z';
      const timeZone = 'America/New_York';

      // Act
      const output = utils.convertUTCDateAndTimeToLocalTime(utcDate, utcTime, timeZone);

      // Assert
      expect(output).toBe('2020-12-11 22:30:00');
    });
  });

  describe('Method: convertLocalDateAndTimeToUTC()', () => {
    it('should return a UTC date from a local date and local time', () => {
      // Arrange
      const localDate = '2020-12-12 12:05:00';
      const localTime = '1970-01-01 22:30:00';
      const timeZone = 'America/New_York';

      // Act
      const output = utils.convertLocalDateAndTimeToUTC(localDate, localTime, timeZone);

      // Assert
      expect(output).toBe('2020-12-13T03:30:00.000Z');
    });
  });
});
