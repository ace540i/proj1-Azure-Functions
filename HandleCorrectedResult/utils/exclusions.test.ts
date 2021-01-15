import { isTestCodeExcluded } from './exclusions';
import { ResultDataDTO } from '../../types';

describe('HandleCorrectedResult / utils / exclusions', () => {
  describe('Method: isTestCodeExcluded', () => {
    it('should return true if test code is excluded', () => {
      // given

      const resultGroup = [
        {
          compoundTestCode: '114',
          testCode: '114B',
        },
      ] as ResultDataDTO[];

      // when
      const output = isTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeTruthy();
    });

    it('should use compoundTestCode for micro tests', () => {
      // given

      const resultGroup = [
        {
          compoundTestCode: '114B',
          testCode: 'AABB',
          orderMethod: 'micro',
        },
      ] as ResultDataDTO[];

      // when
      const output = isTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeTruthy();
    });

    it('should return false if test code is not excluded', () => {
      // given

      const resultGroup = [
        {
          compoundTestCode: '111',
          testCode: '111B',
        },
      ] as ResultDataDTO[];

      // when
      const output = isTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeFalsy();
    });
  });
});
