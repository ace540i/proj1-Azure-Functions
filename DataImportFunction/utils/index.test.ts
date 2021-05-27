import { getCurrentTimeISO, getSubtractedDateTimeISO, getLastRunTimeISO, getStartDateTime } from './index';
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

  describe('Method: getSubtractedDateTimeISO()', () => {
    it('should return formatted and current ISO date given frequency hours', () => {
      // given
      const frequency = undefined;

      // when
      const result = getSubtractedDateTimeISO(frequency);

      // then
      expect(result).toBe('2020-08-05T00:00:00.000Z');
    });
    it('should return formatted and current ISO date given frequency hours', () => {
      // given
      const frequency = 48;

      // when
      const result = getSubtractedDateTimeISO(frequency);

      // then
      expect(result).toBe('2020-08-03T00:00:00.000Z');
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
        expect(output).toBe('2021-01-12T10:15:13.000Z');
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
        expect(output).toBe('2021-04-01T14:25:11.000Z');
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
        expect(output).toBe('2021-01-12T10:15:13.000Z');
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
        expect(output).toBe('2021-04-01T14:25:11.000Z');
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
      expect(output).toBe('2020-08-03T00:00:00.000Z');
    });

    it('should return yesterday if user defined start date is not defined and no valid date found', async () => {
      // given
      process.env.HUB_FETCH_START_HOUR = '';
      mockApi.getLastUpdatedTestResult.mockReset().mockRejectedValue(null);
      mockApi.getLastUpdatedNonEligibleTest.mockReset().mockRejectedValue(null);

      // when
      const output = await getStartDateTime();

      // then
      expect(output).toBe('2020-08-04T04:00:00.000Z');
    });
  });
});
