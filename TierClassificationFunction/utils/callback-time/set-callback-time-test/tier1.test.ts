import { IAlertDataWithResults } from '../../../../types';
import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier 1)', () => {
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
      cloneAlert.tier = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 1 hour next open day', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:38:47';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 14:00:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 22:30: FALSE / Add one hour is before 22:30: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should return current time 22:30', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:38:47';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 22:30: FALSE / Add one hour is before 22:30: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;
      cloneFacility.closeSun = null;
      cloneFacility.closeTimeMWF = null;
      cloneFacility.closeTimeSat = null;
      cloneFacility.closeTimeTTHS = null;

      it('should add 1 hour to the current time', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 20:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 01:30:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should return 22:30 current day', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 23:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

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

      it('should return close time', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 22:00:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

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

      it('should add one hour', () => {
        const spy = jest.spyOn(utils, 'convertUTCToLocalTime').mockImplementation(() => {
          return '2020-10-05 21:20:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(spyServerTz).toBeCalled();
        expect(output).toBe('2020-10-06 02:20:00');
      });
    });
  });
});
