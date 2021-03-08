import { DayTypeEnum, IFacilityDetails, IAlertDataWithResults } from '../../../../types';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import * as apiClient from '../../../../services/api-client';
import * as spectraOperatingHours from '../get-spectra-operating-hours';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier Aki)', () => {
  const spyGetDay = jest.spyOn(utils, 'getDay').mockImplementation(() => {
    return 'Tuesday';
  });

  const spyServerTz = jest.spyOn(utils, 'getServerTimeZone').mockImplementation(() => {
    return 'America/Toronto';
  });

  const spyApi = {
    fetchCSOperatingHours: jest.spyOn(apiClient, 'fetchCSOperatingHours'),
  };

  beforeEach(() => {
    jest.spyOn(spectraOperatingHours, 'getSpectraOperatingHours').mockImplementation(async () => {
      return Promise.resolve({
        currentCloseTime: '2020-10-05 22:30:00',
        nextOpenTime: '2020-10-06 06:30:00',
        nextCloseTime: '2020-10-06 22:30:00',
      });
    });

    spyApi.fetchCSOperatingHours
      .mockResolvedValueOnce({
        id: 3,
        dayType: DayTypeEnum.MONDAY,
        openTime: '1970-01-01 11:30:00 +00:00',
        closeTime: '1970-01-01 03:30:00 +00:00',
      })
      .mockResolvedValueOnce({
        id: 4,
        dayType: DayTypeEnum.TUESDAY,
        openTime: '1970-01-01 11:30:00 +00:00',
        closeTime: '1970-01-01 03:30:00 +00:00',
      });
  });

  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Is close time provided: FALSE / Is it before Spectra Operating Hours: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 4 hours to next facility open time', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 17:00:00');
      });

      it('should add 4 hours to next Spectra Operating Open Hours time', async () => {
        cloneFacility.openTimeSat = null;
        cloneFacility.openTimeMWF = null;
        cloneFacility.openTimeTTHS = null;
        cloneFacility.openSun = null;

        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 14:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before Spectra Operating Hours: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should return Spectra Operating Close Hours current day', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE / Is it before Spectra Operating Hours: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = '1899-12-30 17:00:00';
      cloneFacility.closeTimeMWF = '1899-12-30 17:00:00';
      cloneFacility.closeTimeSat = '1899-12-30 17:00:00';
      cloneFacility.closeTimeTTHS = '1899-12-30 17:00:00';

      it('should add 4 hours after next open day', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 17:00:00');
      });

      it('should add 4 hours after next Spectra Operating Open Hours day', async () => {
        cloneFacility.openTimeTTHS = null;
        cloneFacility.openSun = null;
        cloneFacility.openTimeMWF = null;
        cloneFacility.openTimeSat = null;

        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 14:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE / Is it before Spectra Operating Hours: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = '1899-12-30 17:00:00';
      cloneFacility.closeTimeMWF = '1899-12-30 17:00:00';
      cloneFacility.closeTimeSat = '1899-12-30 17:00:00';
      cloneFacility.closeTimeTTHS = '1899-12-30 17:00:00';

      it('should return Spectra Operating Open Hours current day', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / add 4 hours is before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = '1899-12-30 20:00:00';
      cloneFacility.closeTimeMWF = '1899-12-30 17:00:00';
      cloneFacility.closeTimeSat = '1899-12-30 20:00:00';
      cloneFacility.closeTimeTTHS = '1899-12-30 20:00:00';

      it('should add 4 hour to currentLocalTime', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-11-18 11:30:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-11-18 20:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / add 4 hours is before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = '1899-12-30 20:00:00';
      cloneFacility.closeTimeMWF = '1899-12-30 17:00:00';
      cloneFacility.closeTimeSat = '1899-12-30 20:00:00';
      cloneFacility.closeTimeTTHS = '1899-12-30 20:00:00';

      it('should return close time', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-11-18 16:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-11-19 01:00:00');
      });
    });
  });
});
