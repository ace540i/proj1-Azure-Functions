import { IAlertDataWithResults } from '../../../types';
import { computeCallbackTime } from './compute-callback-time';
import { facility, alert } from './set-callback-time-test/alert-facility-test';

describe('TierClassification - CallBackTime - set-callback-time', () => {
  describe('Method: computeCallbackTime()', () => {
    describe('Conditions = Tier is different from 1, 2 or aki', () => {
      it('should return callBackByTime undefined', () => {
        const cloneAlert: IAlertDataWithResults = Object.assign({ testResults: [] }, alert);
        cloneAlert.tier = 4;
        const output = computeCallbackTime(cloneAlert.tier, cloneAlert.patientType, facility);
        expect(output).toBe(null);
      });
    });
  });
});
