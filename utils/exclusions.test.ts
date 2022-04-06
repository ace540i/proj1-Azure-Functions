import { isCancelCorrectedTestCodeExcluded, isLoadTestCodeExcluded } from './exclusions';
import { ResultDataDTO } from '../types';

describe('HandleCorrectedResult / utils / exclusions', () => {
  describe('Method: isCancelCorrectedTestCodeExcluded', () => {
    it('should return true if test codes combination are excluded', () => {
      // given

      const resultGroup = [
        {
          orderTestCode: '66F',
          resultTestCode: '100V',
        },
      ] as ResultDataDTO[];

      // when
      const output = isCancelCorrectedTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeTruthy();
    });

    it('should return false if test codes combination are not excluded', () => {
      // given

      const resultGroup = [
        {
          orderTestCode: '111',
          resultTestCode: '111B',
        },
      ] as ResultDataDTO[];

      // when
      const output = isCancelCorrectedTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeFalsy();
    });
  });

  describe('Method: isLoadTestCodeExcluded', () => {
    it('should return true if test codes combination are excluded', () => {
      // given

      const resultGroup = [
        {
          orderTestCode: '773E',
          resultTestCode: '773T',
        },
      ] as ResultDataDTO[];

      // when
      const output = isLoadTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeTruthy();
    });

    it('should return false if test codes combination are not excluded', () => {
      // given

      const resultGroup = [
        {
          orderTestCode: '111',
          resultTestCode: '111B',
        },
      ] as ResultDataDTO[];

      // when
      const output = isLoadTestCodeExcluded(resultGroup);

      // then
      expect(output).toBeFalsy();
    });
  });
});
