import moment from 'moment';
import { IAlertDataWithResults } from '../../../../types';
import { IFacilityDetails } from '../../../../types/IFacilityDetails';
import { computeCallbackTime } from '../compute-callback-time';
import * as utils from '../utils';
import { alert, facility } from './alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time (Tier 2)', () => {
  const spyGetDay = jest.spyOn(utils, 'getToday').mockImplementation(() => {
    return 2;
  });

  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Is close time provided: TRUE / Is it before close time: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;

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

    describe('Conditions = Is close time provided: TRUE / Is it before close time: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;

      it('should return close time', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-06 11:30:00';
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

    describe('Conditions = Is close time provided: FALSE / Is it before 10:30 AM: FALSE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeTTHS = null;
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;

      it('should return 10:30 AM next day', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 21:38:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-07 14:30:00');
      });
    });

    describe('Conditions = Is close time provided: FALSE / Is it before 10:30 AM: TRUE', () => {
      const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
      const cloneFacility: IFacilityDetails = Object.assign({}, facility);
      cloneFacility.closeTimeTTHS = null;
      cloneAlert.tier = 2;
      cloneAlert.patientType = 3;

      it('should 10:30 AM current day', () => {
        const spy = jest.spyOn(utils, 'getCurrentTime').mockImplementation(() => {
          return '2020-10-05 09:38:00';
        });

        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, cloneFacility);

        expect(spy).toBeCalled();
        expect(spyGetDay).toBeCalled();
        expect(output).toBe('2020-10-06 14:30:00');
      });
    });
  });
});
