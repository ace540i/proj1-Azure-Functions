import { getHubDefaultDateISO, getImportHubParams, getSubtractedDateTimeISO, getYesterdayISO } from './dates';
import { HubDataImportParamsEnum, IHubDataImportParamDTO } from '../types';
import * as apiClient from '../services/api-client';

jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-08-05T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});

describe('Utils', () => {
  const mockApi = {
    getHubDataImportParamByType: jest
      .spyOn(apiClient, 'getHubDataImportParamByType')
      .mockResolvedValue({} as IHubDataImportParamDTO),
  };

  describe('Method: getImportStartDateTime()', () => {
    it('should return HubDataImportParam lastUpdatedDate if exists', async () => {
      const hubParams: IHubDataImportParamDTO = {
        id: 123,

        sourceLastUpdatedDate: '2021-01-12T10:15:13.000Z',
        offSetLastUpdatedDate: '2021-01-12T10:15:13.000Z',
        importDataType: HubDataImportParamsEnum.AlertCall,
        lastOffSet: 0,
      };
      // given
      mockApi.getHubDataImportParamByType.mockResolvedValue(hubParams);

      // when
      const output = await getImportHubParams(HubDataImportParamsEnum.AlertCall);

      // then
      expect(output).toBe(hubParams);
    });

    it('should return ENV defined start date if property is defined and no valid date found', async () => {
      // given
      process.env.HUB_FETCH_START_HOUR = '48';
      mockApi.getHubDataImportParamByType.mockReset().mockRejectedValue(null);
      // when
      const output = await getImportHubParams(HubDataImportParamsEnum.AlertCall);

      //sourceLastUpdatedDate is determined based on
      // process.env.HUB_FETCH_START_HOUR and currentTime = '2020-08-05T15:02:37.123-04:00'
      const hubParams: IHubDataImportParamDTO = {
        id: 1,
        sourceLastUpdatedDate: '2020-08-03T00:00:00.000Z',
        offSetLastUpdatedDate: '2020-08-03T00:00:00.000Z',
        importDataType: 'AlertCall',
        lastOffSet: 0,
      };
      console.log('output: ', output);
      // then
      expect(output).toEqual(hubParams);
    });

    it('should return yesterday if user defined start date is not defined and no valid date found', async () => {
      // given
      process.env.HUB_FETCH_START_HOUR = '';
      mockApi.getHubDataImportParamByType.mockReset().mockRejectedValue(null);

      // when
      const output = await getImportHubParams(HubDataImportParamsEnum.AlertCall);

      //sourceLastUpdatedDate is determined based on
      //process.env.HUB_FETCH_START_HOUR and currentTime = '2020-08-05T15:02:37.123-04:00'
      const hubParams: IHubDataImportParamDTO = {
        id: 1,
        sourceLastUpdatedDate: '2020-08-04T00:00:00.000Z',
        offSetLastUpdatedDate: '2020-08-04T00:00:00.000Z',
        importDataType: 'AlertCall',
        lastOffSet: 0,
      };
      // then
      expect(output).toEqual(hubParams);
    });
  });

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
});
