import { getCurrentTimeUTC, getLastRunTimeUTC } from './index';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

describe('Utils', () => {
  describe('Method: getLastRunTimeUTC()', () => {
    describe('When last execution time is provided', () => {
      it('should return UTC converted date', () => {
        // given
        const lastExecTime = '2020-08-05T14:45:41.926364-04:00';

        // when
        const result = getLastRunTimeUTC(lastExecTime);

        // then
        expect(result).toBe('8/5/2020 06:45:00PM');
      });
    });

    describe('When last execution time is NOT provided', () => {
      it('should return computed UTC time, based on frequency', () => {
        // given
        const frequency = 5;

        // when
        const result = getLastRunTimeUTC(null, frequency);

        // then
        expect(result).toBe('8/5/2020 06:57:00PM');
      });
    });
  });

  describe('Method: getCurrentTimeUTC()', () => {
    it('should return formatted and UTC converted date', () => {
      // when
      const result = getCurrentTimeUTC();

      // then
      expect(result).toBe('8/5/2020 07:02:00PM');
    });
  });
});
