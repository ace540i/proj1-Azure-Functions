import moment from 'moment';
import { IAlertDataWithResults } from '../../../../types';
import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier Aki)', () => {
  const spyGetDay = jest.spyOn(utils, 'getToday').mockImplementation(() => {
    return 2;
  });

  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / Add 4 hours is it before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;

      it('should add 4 hours', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 06:38:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-05 14:38:00');
      });
    });

    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE / Add 4 hours if is before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;

      it('should return close time', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 23:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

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
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;

      it('should return 10:30 AM next day', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 20:30:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-06 04:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is before 10:30 AM: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeTTHS = null;
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;

      it('should return 4 hours later next open time day', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 20:38:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe(
          moment(
            moment
              .tz(facility.openTimeMWF.toString(), 'YYYY-MM-DD HH:mm:ss', facility.timeZone)
              .utc()
              .add(1, 'days')
              .add(4, 'hours')
              .format('YYYY-MM-DD HH:mm:ss'),
          )
            .utc()
            .format('YYYY-MM-DD HH:mm:ss'),
        );
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is before 10:30 AM: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeTTHS = null;
      cloneAlert.tier = 2;
      cloneAlert.patientType = 1;

      it('should return 10:30 AM current day', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 06:38:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-05 14:30:00');
      });
    });
  });
});
