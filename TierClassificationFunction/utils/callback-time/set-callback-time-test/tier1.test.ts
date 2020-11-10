import moment from 'moment';
import { IAlertDataWithResults } from '../../../../types';
import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier 1)', () => {
  const spyGetDay = jest.spyOn(utils, 'getToday').mockImplementation(() => {
    return 2;
  });

  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / Add 1 hour is it before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 1;

      it('should add 1 hour', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 11:38:47';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-05 16:38:47');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / Add 1 hour is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      cloneAlert.tier = 1;

      it('should return close time', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-06 03:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, facility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe(
          moment(
            moment
              .tz(facility.closeTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
              .utc()
              .format('YYYY-MM-DD HH:mm:ss'),
          )
            .utc()
            .format('YYYY-MM-DD HH:mm:ss'),
        );
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      cloneAlert.tier = 1;

      it('should add 1 hour after open time (next day)', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 16:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, facility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-05 21:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 10:30 AM: TRUE / Add 1 hour is before 10:30 AM', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeTTHS = null;
      cloneAlert.tier = 1;

      it('should return current day 10:30 AM', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 09:20:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-05 14:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 10:30 AM: TRUE / Add 1 hour is after 10:30 AM', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeMWF = null;
      cloneAlert.tier = 1;

      it('should add 1 hour', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 10:20:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-05 15:20:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 10:30 AM: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeTTHS = null;
      cloneAlert.tier = 1;

      it('should add 1 hour after open time next day', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 12:20:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-07 01:00:00');
      });
    });
  });
});
