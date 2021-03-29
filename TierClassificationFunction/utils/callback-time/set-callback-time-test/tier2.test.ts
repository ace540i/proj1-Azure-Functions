import moment from 'moment-timezone';
import { DayTypeEnum, IFacilityDetails, IAlertDataWithResults } from '../../../../types';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import * as apiClient from '../../../../services/api-client';
import * as spectraOperatingHours from '../get-spectra-operating-hours';
import { alert, facility } from './alert-facility-test';
import { SPECTRA_DEFAULT_TIMEZONE } from '../default-timezone';

describe('TierClassification - CallBackTime - set-callback-time (Tier 2)', () => {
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
      cloneAlert.patientType = 3;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should return Spectra Operating Close Hours next day', async () => {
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

    describe('Conditions = Is close time provided: FALSE / Is it before Spectra Operating Hours: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should return Spectra Operating Close Hours current day', async () => {
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 21:30:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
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

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;

      it('should return facility close time', async () => {
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 23:30:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
        });

        const output = await computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06T03:00:00.000Z');
        expect(moment.utc(output).tz(facility.timeZone).format('YYYY-MM-DD HH:mm:ss')).toBe('2020-10-05 23:00:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;

      it('should return Spectra Operating Close Hours current day', async () => {
        const spy = jest.spyOn(utils, 'convertLocalTimeToUTC').mockImplementation(() => {
          return moment.tz('2020-10-05 20:30:00', 'YYYY-MM-DD HH:mm:ss', facility.timeZone).toISOString();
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
  });
});
