import { getHubDefaultDateISO, getYesterdayISO } from './dates';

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
      expect(result).toBe('2020-08-04T00:00:00.000Z');
    });
  });
  describe('Method: getHubDefaultDateISO()', () => {
    it('should return Hub config date if env is defined', () => {
      // when
      process.env.HUB_FETCH_START_HOUR = '48';
      const result = getHubDefaultDateISO();

      // then
      expect(result).toBe('2020-08-03T00:00:00.000Z');
    });
    it('should return yesterday if Hub config date if env is undefined', () => {
      // when
      process.env.HUB_FETCH_START_HOUR = '';
      const result = getHubDefaultDateISO();

      // then
      expect(result).toBe('2020-08-04T00:00:00.000Z');
    });
  });
});
