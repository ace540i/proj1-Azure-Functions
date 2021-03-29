import { getSpectraOperatingHours } from './get-spectra-operating-hours';
import * as apiClient from '../../../services/api-client';
import { DayTypeEnum } from '../../../types';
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

      // Act
      const output = await getSpectraOperatingHours();

      // Assert
      expect(output).toEqual({
        currentCloseTime: '2021-01-01T03:30:00.000Z',
        nextCloseTime: '2021-01-02T01:30:00.000Z',
        nextOpenTime: '2021-01-02T12:00:00.000Z',
      });
    });
  });
});
