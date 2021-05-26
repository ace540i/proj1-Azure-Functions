import { isRelevantCanceledReason } from ".";
import { HLabCancelData } from "../../types";


describe('Generate Cancelation Report', () => {
  describe('METHOD : isRelevantCanceledReason', () => {
    it('Should return true if the cancelation reason isn\'t part of the exceptions', (done) => {
      const testReasons = [
        'Misslabeled specimen.',
        'No speciment(s) received.',
        'Cannot perform calc.; components canceled'
      ];
      const errors = [];
      testReasons.forEach((reason) => {
        const isValid = isRelevantCanceledReason({ condname: reason } as HLabCancelData);
        try {
          expect(isValid).toBe(true);
        } catch (error) {
          errors.push(`'${reason}' should be a valid reason, but fails`);
        }
      })
      if (errors.length > 0) {
        done.fail(errors.join('\n'));
      } else {
        done();
      }
    });

    it('Should return false if the cancelation reason is part of the exceptions', (done) => {
      const testReasons = [
        'Canceled by OLA',
        'Canceled by client.',
        'Test canceled: not needed.',
        'Tests canceled: not needed.',
      ];
      const errors = [];
      testReasons.forEach((reason) => {
        const isValid = isRelevantCanceledReason({ condname: reason } as HLabCancelData);
        try {
          expect(isValid).toBe(false);
        } catch (error) {
          errors.push(`'${reason}' should be an invalid reason, but passes`);
        }
      })
      if (errors.length > 0) {
        done.fail(errors.join('\n'));
      } else {
        done();
      }
    });
  });
});
