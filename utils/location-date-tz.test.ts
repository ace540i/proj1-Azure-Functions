import { getUTCDateByLocationTimezone } from './location-date-tz';

describe('Utils', () => {
  describe('Method: getUTCDateByLocationTimezone()', () => {
    const dateAsNumber = 202001011635;
    const dateAsString = '2020-01-01 16:35:00';
    const dateAsISOString = '20200101T1635';

    const executeTest = (location: 'SE' | 'SW' | 'SS', expected: string) => {
      // Act
      const utcDateResult1 = getUTCDateByLocationTimezone(dateAsNumber, location, 'YYYYMMDDHHmm').format(
        'YYYY-MM-DD HH:mm:ss Z',
      );
      const utcDateResult2 = getUTCDateByLocationTimezone(dateAsString, location).format('YYYY-MM-DD HH:mm:ss Z');
      const utcDateResult3 = getUTCDateByLocationTimezone(dateAsISOString, location).format('YYYY-MM-DD HH:mm:ss Z');

      // Assert
      expect(utcDateResult1).toEqual(expected);
      expect(utcDateResult2).toEqual(expected);
      expect(utcDateResult3).toEqual(expected);
    };

    it('should return utc date of a SE (EST) lab location', () => {
      // Arrange
      const eastWestFlag = 'SE';
      const expected = '2020-01-01 21:35:00 +00:00';

      // Act & Assert
      executeTest(eastWestFlag, expected);
    });
    it('should return utc date of a SW (PST) lab location', () => {
      // Arrange
      const eastWestFlag = 'SW';
      const expected = '2020-01-02 00:35:00 +00:00';

      // Act & Assert
      executeTest(eastWestFlag, expected);
    });
    it('should return utc date of a SS (CST) lab location', () => {
      // Arrange
      const eastWestFlag = 'SS';
      const expected = '2020-01-01 22:35:00 +00:00';

      // Act & Assert
      executeTest(eastWestFlag, expected);
    });
  });
});
