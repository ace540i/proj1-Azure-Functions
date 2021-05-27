import { getYesterday } from './dates';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

describe('Utils', () => {
  describe('Method: getYesterday()', () => {
    it("should return formatted yesterday's date", () => {
      // when
      const result = getYesterday();

      // then
      expect(result).toBe('8/4/2020 12:00:00.000AM');
    });
  });
});
