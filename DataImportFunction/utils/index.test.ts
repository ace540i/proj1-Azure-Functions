import { getCurrentTimeUTC, getLastRunTimeUTC, getStartDateTime, getYesterday } from './index';
import * as apiClient from '../../services/api-client';
import { ISavedTestResult } from '../../types';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

const mockApi = {
  getLastUpdatedTestResult: jest.spyOn(apiClient, 'getLastUpdatedTestResult').mockResolvedValue({} as ISavedTestResult),
};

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

  describe('Method: getYesterday()', () => {
    it("should return formatted yesterday's date", () => {
      // when
      const result = getYesterday();

      // then
      expect(result).toBe('8/4/2020 12:00:00AM');
    });
  });

  describe('Method: getStartDateTime()', () => {
    it('should return last update time from fetched test result', async () => {
      // given

      mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue({
        id: 123,
        lastUpdateTime: '2021-01-12T10:15:13.000Z',
      } as ISavedTestResult);

      // when
      const output = await getStartDateTime();

      // then
      expect(output).toBe('1/12/2021 10:15:13AM');
    });

    it('should return yesterday otherwise', async () => {
      // given
      mockApi.getLastUpdatedTestResult.mockReset().mockRejectedValue(undefined);

      // when
      const output = await getStartDateTime();

      // then
      expect(output).toBe('8/4/2020 12:00:00AM');
    });
  });
});
