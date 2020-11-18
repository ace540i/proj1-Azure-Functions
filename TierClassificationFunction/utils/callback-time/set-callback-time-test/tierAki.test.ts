import { IAlertDataWithResults } from '../../../../types';
import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier Aki)', () => {
  const spyGetDay = jest.spyOn(utils, 'getDay').mockImplementation(() => {
    return 'Tuesday';
  });

  const spyServerTz = jest.spyOn(utils, 'getServerTimeZone').mockImplementation(() => {
    return 'America/Toronto';
  });

  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Is close time provided: FALSE / Is it before 22:30: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 4 hours', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:00:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 17:00:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 22:30: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should return 22:30 current day', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:00:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE / Is it before 22:30: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = '1899-12-30 17:00:00';
      cloneFacility.closeTimeMWF = '1899-12-30 17:00:00';
      cloneFacility.closeTimeSat = '1899-12-30 17:00:00';
      cloneFacility.closeTimeTTHS = '1899-12-30 17:00:00';

      it('should add 4 hours after next open day', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:00:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 17:00:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE / Is it before 22:30: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;
      cloneFacility.closeSun = '1899-12-30 17:00:00';
      cloneFacility.closeTimeMWF = '1899-12-30 17:00:00';
      cloneFacility.closeTimeSat = '1899-12-30 17:00:00';
      cloneFacility.closeTimeTTHS = '1899-12-30 17:00:00';

      it('should retuen 22:30 current day', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:00:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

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

      it('should add 4 hour to currentLocalTime', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-11-18 11:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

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

      it('should return close time', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-11-18 16:00:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-11-19 01:00:00');
      });
    });
  });
});
