import { getCurrentTimeISO, getLastRunTimeISO } from './index';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

describe('Utils', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Method: getLastRunTimeISO()', () => {
    describe('When last execution time is provided', () => {
      it('should return ISO converted date', () => {
        // given
        const lastExecTime = '2020-08-05T14:45:41.926364-04:00';

        // when
        const result = getLastRunTimeISO(lastExecTime);

        // then
        expect(result).toBe('2020-08-05T18:45:00.000Z');
      });
    });

    describe('When last execution time is NOT provided', () => {
      it('should return computed ISO time, based on frequency', () => {
        // given
        const frequency = 5;

        // when
        const result = getLastRunTimeISO(null, frequency);

        // then
        expect(result).toBe('2020-08-05T18:57:00.000Z');
      });
    });
  });

  describe('Method: getCurrentTimeISO()', () => {
    it('should return formatted and ISO current converted date', () => {
      // when
      const result = getCurrentTimeISO();

      // then
      expect(result).toBe('2020-08-05T19:02:00.000Z');
    });
  });
});
