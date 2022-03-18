import { isTestCodeExcluded } from './exclusions';
import { ResultDataDTO } from '../../types';

describe('HandleCorrectedResult / utils / exclusions', () => {
  describe('Method: isTestCodeExcluded', () => {
    it('should return true if test code is excluded', () => {
      // given

      const resultGroup = [
        {
          orderTestCode: '66F',
          resultTestCode: '100V',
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
          orderTestCode: '111',
          resultTestCode: '111B',
        },
      ] as ResultDataDTO[];

      // when
      const output = isTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeFalsy();
    });
  });
});
