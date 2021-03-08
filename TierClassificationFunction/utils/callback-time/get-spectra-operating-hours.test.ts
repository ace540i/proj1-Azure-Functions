import moment from 'moment';
import { getSpectraOperatingHours } from './get-spectra-operating-hours';
import * as apiClient from '../../../services/api-client';
import { DayTypeEnum } from '../../../types/DayTypeEnum';
import { formatMoment } from './utils';
import * as utils from './utils';

describe('TierClassification - CallBackTime - get-spectra-operating-hours', () => {
  const spyApi = {
    fetchCSOperatingHours: jest.spyOn(apiClient, 'fetchCSOperatingHours'),
  };

  const commonDate = '2021-01-01 15:38:00';

  jest.spyOn(utils, 'getCurrentTimeUTC').mockImplementation(() => {
    return commonDate;
  });

  beforeEach(() => {
    spyApi.fetchCSOperatingHours.mockReset();
  });

  describe('Method: getSpectraOperatingHours()', () => {
    describe('-----', () => {
      it('should return current and next date times with Spectra default timezone', async () => {
        // Arrange
        spyApi.fetchCSOperatingHours
          .mockResolvedValueOnce({
            id: 7,
            dayType: DayTypeEnum.FRIDAY,
            openTime: '1970-01-01 11:30:00 +00:00',
            closeTime: '1970-01-01 03:30:00 +00:00',
          })
          .mockResolvedValueOnce({
            id: 8,
            dayType: DayTypeEnum.SATURDAY,
            openTime: '1970-01-01 12:00:00 +00:00',
            closeTime: '1970-01-01 01:30:00 +00:00',
          });
        const currentCloseTime = formatMoment(
          moment(commonDate).set({
            hour: 22,
            minute: 30,
            second: 0,
          }),
        );
        const nextCloseTime = formatMoment(
          moment(commonDate).add(1, 'day').set({
            hour: 20,
            minute: 30,
            second: 0,
          }),
        );
        const nextOpenTime = formatMoment(
          moment(commonDate).add(1, 'day').set({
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
});
