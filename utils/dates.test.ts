import { getYesterdayISO } from './dates';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

describe('Utils', () => {
  describe('Method: getYesterdayISO()', () => {
    it("should return formatted yesterday's date", () => {
      // when
      const result = getYesterdayISO();

      // then
      expect(result).toBe('2020-08-04T04:00:00.000Z');
    });
  });
});
