import * as testRules from '../testing-data/testing-classification-rules';
import * as testingExceptionRules from '../testing-data/testing-exception-rules';
import { getExceptionTier, getSubtestClassification } from './rules-parser';
import { ResultDataDTO } from '../../../types';
import { TestResultTiers } from './types';

describe('Classification Methods', () => {
  describe('Method: getSubtestClassification()', () => {
    it('should return Tier 2 if result > 8 for Potassium water', async () => {
      // given

      const resultData = {
        textualResultFull: '8.1',
      };

      const resultGroup = [resultData];

      const rules = testRules.rulesFor58;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules, resultGroup as ResultDataDTO[]);

      // then
      expect(output).toBe(2);
    });
  });
  describe('Method: getSubtestClassification()', () => {
    it('should return Tier 1 if result >= .5 for Endotoxin Dialysate', async () => {
      // given

      const resultData = {
        textualResultFull: '0.500',
      };

      const resultGroup = [resultData];

      const rules = testRules.rulesFor851G;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules, resultGroup as ResultDataDTO[]);

      // then
      expect(output).toBe(2);
    });
  });
});
