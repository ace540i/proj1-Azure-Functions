import moment from 'moment-timezone';
import { DayTypeEnum, IFacilityDetails, IAlertDataWithResults } from '../../../../types';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import * as apiClient from '../../../../services/api-client';
import * as spectraOperatingHours from '../get-spectra-operating-hours';
import { alert, facility } from './alert-facility-test';
import { SPECTRA_DEFAULT_TIMEZONE } from '../default-timezone';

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
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 4 hours to next facility open time', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return moment.tz('2020-10-05 23:35:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T17:00:00.000Z');
        // facility open time + 4 hours = 09:00:00 + 4h = 13:00:00
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-06 13:00:00');
      });

      it('should add 4 hours to next Spectra Operating Open Hours time', async () => {
        cloneFacility.openTimeSat = null;
        cloneFacility.openTimeMWF = null;
        cloneFacility.openTimeTTHS = null;
        cloneFacility.openSun = null;

        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return moment.tz('2020-10-05 23:35:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T15:30:00.000Z');
        // Spectra Operating Open Hours time + 4 hours = 07:30:00 + 4h = 11:30:00 (Always EST)
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-06 11:30:00',
        );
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
          return moment.tz('2020-10-05 21:00:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T03:30:00.000Z');
        // Spectra Operating Open Hours time = 23:30:00 (Always EST)
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-05 23:30:00',
        );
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
          return moment.tz('2020-10-05 23:35:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T17:00:00.000Z');
        // facility next open time + 4 hours = 09:00:00 + 4h = 13:00:00
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-06 13:00:00');
      });

      it('should add 4 hours after next Spectra Operating Open Hours day', async () => {
        cloneFacility.openTimeTTHS = null;
        cloneFacility.openSun = null;
        cloneFacility.openTimeMWF = null;
        cloneFacility.openTimeSat = null;

        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return moment.tz('2020-10-05 23:35:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T15:30:00.000Z');
        // Spectra Operating Open Hours time + 4 hours = 07:30:00 + 4h = 11:30:00 (Always EST)
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-06 11:30:00',
        );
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
      cloneFacility.openTimeSat = null;
      cloneFacility.openTimeMWF = null;
      cloneFacility.openTimeTTHS = null;
      cloneFacility.openSun = null;

      it('should add 4 hours to Spectra Operating Open Hours current day', async () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return moment.tz('2020-10-05 23:35:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T15:30:00.000Z');
        // Spectra Operating Current Open Hours time = 07:30:00 + 4h = 11:30:00 (Always EST)
        expect(moment.utc(output).tz(SPECTRA_DEFAULT_TIMEZONE).format('YYYY-MM-DD HH:mm:ss')).toBe(
          '2020-10-06 11:30:00',
        );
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
          return moment.tz('2020-11-18 11:30:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-11-18T20:30:00.000Z');
        // current time 11:30 + 4 hours = 15:00:00
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-11-18 15:30:00');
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
          return moment.tz('2020-11-18 16:00:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-11-19T01:00:00.000Z');
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-11-18 20:00:00');
      });
    });
  });
});
