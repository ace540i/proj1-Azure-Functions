import { getLastRunTimeUTC } from './index';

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
        expect(result).toBe('2020-08-05 18:45:00');
      });
    });

    describe('When last execution time is NOT provided', () => {
      it('should return computed UTC time, based on frequency', () => {
        // given
        const frequency = 5;

        // when
        const result = getLastRunTimeUTC(null, frequency);

        // then
        expect(result).toBe('2020-08-05 18:57:00');
      });
    });
  });
});
