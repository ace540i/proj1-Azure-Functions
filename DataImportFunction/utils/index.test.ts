import {
  getCurrentTimeUTC,
  getSubtractedDateTimeUTC,
  getLastRunTimeUTC,
  getStartDateTime,
  getDateTimeUTC,
} from './index';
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
  getLastUpdatedNonEligibleTest: jest
    .spyOn(apiClient, 'getLastUpdatedNonEligibleTest')
    .mockResolvedValue({} as INonEligibleTest),
};

describe('Utils', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Method: getLastRunTimeUTC()', () => {
    describe('When last execution time is provided', () => {
      it('should return UTC converted date', () => {
        // given
        const lastExecTime = '2020-08-05T14:45:41.926364-04:00';

        // when
        const result = getLastRunTimeUTC(lastExecTime);

        // then
        expect(result).toBe('8/5/2020 06:45:00.000PM');
      });
    });

    describe('When last execution time is NOT provided', () => {
      it('should return computed UTC time, based on frequency', () => {
        // given
        const frequency = 5;

        // when
        const result = getLastRunTimeUTC(null, frequency);

        // then
        expect(result).toBe('8/5/2020 06:57:00.000PM');
      });
    });
  });

  describe('Method: getCurrentTimeUTC()', () => {
    it('should return formatted and UTC current converted date', () => {
      // when
      const result = getCurrentTimeUTC();

      // then
      expect(result).toBe('8/5/2020 07:02:00.000PM');
    });
  });

  describe('Method: getDateTimeUTC()', () => {
    it('should return formatted and UTC current converted date', () => {
      // give
      const date = '2020-01-01';

      // when
      const result = getDateTimeUTC(date);

      // then
      expect(result).toBe('1/1/2020 05:00:00.000AM');
    });
  });

  describe('Method: getSubtractedDateTimeUTC()', () => {
    it('should return formatted and current UTC date given frequency hours', () => {
      // given
      const frequency = undefined;

      // when
      const result = getSubtractedDateTimeUTC(frequency);

      // then
      expect(result).toBe('8/5/2020 07:02:00.000PM');
    });
    it('should return formatted and current UTC date given frequency hours', () => {
      // given
      const frequency = 48;

      // when
      const result = getSubtractedDateTimeUTC(frequency);

      // then
      expect(result).toBe('8/3/2020 07:02:00.000PM');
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

        mockApi.getLastUpdatedNonEligibleTest.mockReset().mockResolvedValue(null);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('1/12/2021 10:15:13.000AM');
      });
    });

    describe('If a non-eligible test is found but no test result', () => {
      it('should return created time from non-eligible item', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue(null);

        mockApi.getLastUpdatedNonEligibleTest.mockReset().mockResolvedValue(({
          id: 345,
          lastUpdatedTime: '2021-04-01T14:25:11.000Z',
        } as unknown) as INonEligibleTest);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('4/1/2021 02:25:11.000PM');
      });
    });

    describe('If both entities are found', () => {
      it('should return last update time from test result if most recent', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue({
          id: 123,
          lastUpdateTime: '2021-01-12T10:15:13.000Z',
        } as ISavedTestResult);

        mockApi.getLastUpdatedNonEligibleTest.mockReset().mockResolvedValue(({
          id: 345,
          lastUpdatedTime: '2021-01-11T14:25:11.000Z',
        } as unknown) as INonEligibleTest);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('1/12/2021 10:15:13.000AM');
      });

      it('should return lastUpdatedTime from non-eligible if most recent', async () => {
        // given

        mockApi.getLastUpdatedTestResult.mockReset().mockResolvedValue({
          id: 123,
          lastUpdateTime: '2021-01-12T10:15:13.000Z',
        } as ISavedTestResult);

        mockApi.getLastUpdatedNonEligibleTest.mockReset().mockResolvedValue(({
          id: 345,
          lastUpdatedTime: '2021-04-01T14:25:11.000Z',
        } as unknown) as INonEligibleTest);

        // when
        const output = await getStartDateTime();

        // then
        expect(output).toBe('4/1/2021 02:25:11.000PM');
      });
    });

    it('should return ENV defined start date if property is defined and no valid date found', async () => {
      // given
      process.env.HUB_FETCH_START_HOUR = '48';
      mockApi.getLastUpdatedTestResult.mockReset().mockRejectedValue(null);
      mockApi.getLastUpdatedNonEligibleTest.mockReset().mockRejectedValue(null);

      // when
      const output = await getStartDateTime();

      // then
      expect(output).toBe('8/3/2020 07:02:00.000PM');
    });

    it('should return yesterday if user defined start date is not defined and no valid date found', async () => {
      // given
      process.env.HUB_FETCH_START_HOUR = '';
      mockApi.getLastUpdatedTestResult.mockReset().mockRejectedValue(null);
      mockApi.getLastUpdatedNonEligibleTest.mockReset().mockRejectedValue(null);

      // when
      const output = await getStartDateTime();

      // then
      expect(output).toBe('8/4/2020 12:00:00.000AM');
    });
  });
});
