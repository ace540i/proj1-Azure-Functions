import { getTier } from './get-tier';
import { alert } from './set-callback-time-test/alert-facility-test';

describe('TierClassification - CallBackTime - get-tier', () => {
  describe('Method: getTier()', () => {
    it('should return 1 if tier is 1', () => {
      alert.tier = 1;
      const output = getTier(alert.tier, alert.patientType);
      expect(output).toBe('1');
    });
    it('should return 2 if tier is 2 and patienType is not 1', () => {
      alert.tier = 2;
      alert.patientType = 2;
      const output = getTier(alert.tier, alert.patientType);
      expect(output).toBe('2');
    });
    it('should return aki if tier is 2 and patienType is 1', () => {
      alert.tier = 2;
      alert.patientType = 1;
      const output = getTier(alert.tier, alert.patientType);
      expect(output).toBe('aki');
    });
    it('should return the alert tier if is not 1, 2', () => {
      alert.tier = 4;
      const output = getTier(alert.tier, alert.patientType);
      expect(output).toBe('4');
    });
  });
});
