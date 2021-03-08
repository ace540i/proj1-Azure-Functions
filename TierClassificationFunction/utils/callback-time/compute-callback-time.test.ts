import { IAlertDataWithResults } from '../../../types';
import { computeCallbackTime } from './compute-callback-time';
import { facility, alert } from './set-callback-time-test/alert-facility-test';
import * as apiClient from '../../../services/api-client';
import { DayTypeEnum } from '../../../types/DayTypeEnum';

describe('TierClassification - CallBackTime - set-callback-time', () => {
  const spyApi = {
    fetchCSOperatingHours: jest.spyOn(apiClient, 'fetchCSOperatingHours'),
  };

  beforeEach(() => {
    spyApi.fetchCSOperatingHours.mockResolvedValue({
      id: 3,
      dayType: DayTypeEnum.MONDAY,
      openTime: '1970-01-01 11:30:00 +00:00',
      closeTime: '1970-01-01 03:30:00 +00:00',
    });
  });

  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Tier is different from 1, 2 or aki', () => {
      it('should return callBackByTime undefined', async () => {
        const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
        cloneAlert.tier = 4;
        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, facility);
        expect(output).toBe(null);
      });
    });
    /*
    describe('Conditions = Tier is 2', () => {
      it('should TBH', async () => {
        const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
        const cloneFacility = Object.assign(
          {
            openTimeMWF: null,
            openTimeTTHS: null,
            openTimeSat: null,
            openSun: null,
            closeTimeMWF: null,
            closeTimeTTHS: null,
            closeTimeSat: null,
            closeSun: null,
            timeZone: 'America/Los_Angeles',
          },
          facility,
        );
        cloneAlert.tier = 2;

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);
        expect(output).toBe(null);
      });
    });*/
  });
});
