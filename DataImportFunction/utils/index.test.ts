import { getCurrentTimeUTC, getLastRunTimeUTC, getStartDateTime, getYesterday } from './index';
import * as apiClient from '../../services/api-client';
import { ISavedTestResult } from '../../types';
import { INonEligibleTest } from '../../types/INonEligibleTest';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

const mockApi = {
  getLastUpdatedTestResult: jest.spyOn(apiClient, 'getLastUpdatedTestResult').mockResolvedValue({} as ISavedTestResult),
  getLatestNonEligibleTest: jest.spyOn(apiClient, 'getLatestNonEligibleTest').mockResolvedValue({} as INonEligibleTest),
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
    describe('If a test result is found but no non-eligible', () => {
      it('should return last update time from fetched test result', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue({
          id: 123,
          lastUpdateTime: '2021-01-12T10:15:13.000Z',
        } as ISavedTestResult);

        mockApi.getLatestNonEligibleTest.mockReset().mockResolvedValue(null);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('1/12/2021 10:15:13AM');
      });
    });

    describe('If a non-eligible test is found but no test result', () => {
      it('should return created time from non-eligible item', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue(null);

        mockApi.getLatestNonEligibleTest.mockReset().mockResolvedValue(({
          id: 345,
          timeCreated: '2021-04-01T14:25:11.000Z',
        } as unknown) as INonEligibleTest);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('4/1/2021 02:25:11PM');
      });
    });

    describe('If both entities are found', () => {
      it('should return last update time from test result if most recent', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue({
          id: 123,
          lastUpdateTime: '2021-01-12T10:15:13.000Z',
        } as ISavedTestResult);

        mockApi.getLatestNonEligibleTest.mockReset().mockResolvedValue(({
          id: 345,
          timeCreated: '2021-01-11T14:25:11.000Z',
        } as unknown) as INonEligibleTest);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('1/12/2021 10:15:13AM');
      });

      it('should return timeCreated from non-eligible if most recent', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue({
          id: 123,
          lastUpdateTime: '2021-01-12T10:15:13.000Z',
        } as ISavedTestResult);

        mockApi.getLatestNonEligibleTest.mockReset().mockResolvedValue(({
          id: 345,
          timeCreated: '2021-04-01T14:25:11.000Z',
        } as unknown) as INonEligibleTest);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('4/1/2021 02:25:11PM');
      });
    });

    it('should return yesterday if no valid date found', async () => {
      // given
      mockApi.getLastUpdatedTestResult.mockReset().mockRejectedValue(null);
      mockApi.getLatestNonEligibleTest.mockReset().mockRejectedValue(null);

      // when
      const output = await getStartDateTime();

      // then
      expect(output).toBe('8/4/2020 12:00:00AM');
    });
  });
});
