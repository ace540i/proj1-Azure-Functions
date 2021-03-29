import moment from 'moment-timezone';
import { DayTypeEnum, IFacilityDetails, IAlertDataWithResults } from '../../../../types';
import { computeCallbackTime } from '../compute-callback-time';
import * as apiClient from '../../../../services/api-client';
import * as utils from '../utils';
import * as spectraOperatingHours from '../get-spectra-operating-hours';
import { alert, facility } from './alert-facility-test';
import { SPECTRA_DEFAULT_TIMEZONE } from '../default-timezone';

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
        currentCloseTime: '2020-10-06T03:30:00.000Z',
        nextOpenTime: '2020-10-06T11:30:00.000Z',
        nextCloseTime: '2020-10-07T03:30:00.000Z',
      });
    });

    spyApi.fetchCSOperatingHours
      .mockResolvedValueOnce({
        id: 3,
        dayType: DayTypeEnum.MONDAY,
        openTime: '1970-01-01T11:30:00.000Z',
        closeTime: '1970-01-01T03:30:00.000Z',
      })
      .mockResolvedValueOnce({
        id: 4,
        dayType: DayTypeEnum.TUESDAY,
        openTime: '1970-01-01T11:30:00.000Z',
        closeTime: '1970-01-01T03:30:00.000Z',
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
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 23:38:47', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T14:00:00.000Z');
        // next open day + 1 hour = 09:00:00 + 1 hour = 10:00:00
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-06 10:00:00');
      });

      it('should add 1 hour next Spectra Operating Open Hours', async () => {
        cloneFacility.openTimeTTHS = null;
        cloneFacility.openSun = null;
        cloneFacility.openTimeMWF = null;
        cloneFacility.openTimeSat = null;

        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 23:38:47', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T12:30:00.000Z');
        // Spectra Operating Open Hours + 1 hour = 07:30:00 + 1 hour = 08:30:00 (Always EST)
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-06 08:30:00',
        );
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
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 22:38:47', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).utc().toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T03:30:00.000Z');
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-05 23:30:00',
        );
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
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 20:30:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T01:30:00.000Z');
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-05 21:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should return current Spectra Operating Close Hours day', async () => {
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 23:30:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T03:30:00.000Z');
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-05 23:30:00',
        );
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / add one hour is before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should return close time', async () => {
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 22:00:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T03:00:00.000Z');
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-05 23:00:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / add one hour is before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should add one hour', async () => {
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 21:20:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T02:20:00.000Z');
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-05 22:20:00');
      });
    });
  });
});
