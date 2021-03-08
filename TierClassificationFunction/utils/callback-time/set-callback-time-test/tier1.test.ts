import { DayTypeEnum, IFacilityDetails, IAlertDataWithResults } from '../../../../types';
import { computeCallbackTime } from '../compute-callback-time';
import * as apiClient from '../../../../services/api-client';
import * as utils from '../utils';
import * as spectraOperatingHours from '../get-spectra-operating-hours';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier 1)', () => {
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
      cloneAlert.tier = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 1 hour next open day', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:38:47';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 14:00:00');
      });

      it('should add 1 hour next Spectra Operating Open Hours', async () => {
        cloneFacility.openTimeTTHS = null;
        cloneFacility.openSun = null;
        cloneFacility.openTimeMWF = null;
        cloneFacility.openTimeSat = null;

        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:38:47';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 11:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before Spectra Operating Hours: TRUE / Add one hour is before Spectra Operating Hours: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should return current Spectra Operating Close Hours', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:38:47';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before Spectra Operating Hours: TRUE / Add one hour is before Spectra Operating Hours: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 1 hour to the current time', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 20:30:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 01:30:00');
      });
      it('should return the current Spectra Operating Close Hours', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 22:15:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should return current Spectra Operating Close Hours day', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:30:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / add one hour is before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should return close time', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 22:00:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 03:00:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / add one hour is before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should add one hour', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:20:00';
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:20:00');
      });
    });
  });
});
