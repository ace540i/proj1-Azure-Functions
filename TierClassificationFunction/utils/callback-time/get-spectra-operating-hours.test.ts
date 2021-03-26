import moment from 'moment';
import { getSpectraOperatingHours } from './get-spectra-operating-hours';
import * as apiClient from '../../../services/api-client';
import { DayTypeEnum } from '../../../types';
import { formatMoment } from './utils';
import * as utils from './utils';

describe('TierClassification - CallBackTime - get-spectra-operating-hours', () => {
  const spyApi = {
    fetchCSOperatingHours: jest.spyOn(apiClient, 'fetchCSOperatingHours'),
  };

  const commonDate = '2021-01-01T15:38:00.000Z';

  jest.spyOn(utils, 'getCurrentTimeUTC').mockImplementation(() => {
    return commonDate;
  });

  beforeEach(() => {
    spyApi.fetchCSOperatingHours.mockReset();
  });

  describe('Method: getSpectraOperatingHours()', () => {
    it('should return current and next date times with Spectra default timezone', async () => {
      // Arrange
      spyApi.fetchCSOperatingHours
        .mockResolvedValueOnce({
          id: 7,
          dayType: DayTypeEnum.FRIDAY,
          openTime: '1970-01-01T11:30:00.000Z',
          closeTime: '1970-01-01T03:30:00.000Z',
        })
        .mockResolvedValueOnce({
          id: 8,
          dayType: DayTypeEnum.SATURDAY,
          openTime: '1970-01-01T12:00:00.000Z',
          closeTime: '1970-01-01T01:30:00.000Z',
        });

      const currentCloseTime = formatMoment(
        moment.utc(commonDate).set({
          hour: 22,
          minute: 30,
          second: 0,
        }),
      );
      const nextCloseTime = formatMoment(
        moment.utc(commonDate).add(1, 'day').set({
          hour: 20,
          minute: 30,
          second: 0,
        }),
      );
      const nextOpenTime = formatMoment(
        moment.utc(commonDate).add(1, 'day').set({
          hour: 7,
          minute: 0,
          second: 0,
        }),
      );

      // Act
      const output = await getSpectraOperatingHours();

      // Assert
      expect(output).toEqual({ currentCloseTime, nextCloseTime, nextOpenTime });
    });
  });
});
