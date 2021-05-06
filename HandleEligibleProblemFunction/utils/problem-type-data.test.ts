import { getECMPDCodes, getMCCMissingCodes } from './problem-type-data';

describe('HandleEligibleProblem / utils / ProblemTypeData', () => {
  describe('Method: getECMPDCodes', () => {
    it('should extract codes from comment string', () => {
      // given
      const testComment = 'eCube:157,622,66U';

      // when
      const output = getECMPDCodes(testComment);

      // then
      expect(Array.isArray(output)).toBeTruthy();
      expect(output).toEqual(['157', '622', '66U']);
    });
  });

  describe('Method: getMCCMissingCodes', () => {
    it('should extract codes from comment string', () => {
      // given
      const testComment = 'MCC Missing codes are 104,105,106,';

      // when
      const output = getMCCMissingCodes(testComment);

      // then
      expect(Array.isArray(output)).toBeTruthy();
      expect(output).toEqual(['104', '105', '106']);
    });
  });
});
