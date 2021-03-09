import * as testRules from '../testing-data/testing-classification-rules';
import * as testingExceptionRules from '../testing-data/testing-exception-rules';
import { getExceptionTier, getSubtestClassification } from './rules-parser';
import { ResultDataDTO } from '../../../types';
import { TestResultTiers } from './types';

describe('Classification Methods', () => {
  describe('Method: getSubtestClassification()', () => {
    it('should return Tier 2 if result < 3', async () => {
      // given

      const resultData = {
        textualNumericResult: '2.8',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(2);
    });

    it('should return Tier 2 if result < 3 (with operator <)', async () => {
      // given

      const resultData = {
        textualNumericResult: '<3.0009',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(2);
    });

    it('should return Tier 2 if result < 3 (with operator >)', async () => {
      // given

      const resultData = {
        textualNumericResult: '>2.1',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(2);
    });

    it('should return Tier 2 if result > 7', async () => {
      // given

      const resultData = {
        textualNumericResult: '7.1',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(2);
    });

    it('should return Tier 2 if result > 7 (with operator <)', async () => {
      // given

      const resultData = {
        textualNumericResult: '< 7.1',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(2);
    });

    it('should return Tier 2 if result > 7 (with operator >)', async () => {
      // given

      const resultData = {
        textualNumericResult: '>6.9999',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(2);
    });

    it('should return Tier 3 if result < 3.2', async () => {
      // given

      const resultData = {
        textualNumericResult: '3.05',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(3);
    });

    it('should return Tier 3 if result < 3.2 (with operator <)', async () => {
      // given

      const resultData = {
        textualNumericResult: '<3.2',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(3);
    });

    it('should return Tier 3 if result < 3.2 (with operator >)', async () => {
      // given

      const resultData = {
        textualNumericResult: '>3',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(3);
    });

    it('should return Tier 3 if result > 6.3', async () => {
      // given

      const resultData = {
        textualNumericResult: '6.4',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(3);
    });

    it('should return Tier 3 if result > 6.3 (with operator <)', async () => {
      // given

      const resultData = {
        textualNumericResult: '<6.4',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(3);
    });

    it('should return Tier 3 if result > 6.3 (with operator >)', async () => {
      // given

      const resultData = {
        textualNumericResult: '> 6.299',
      };

      const rules = testRules.potassiumRules;

      // when
      const output = await getSubtestClassification(resultData as ResultDataDTO, rules);

      // then
      expect(output).toBe(3);
    });

    describe('Result Group handling - Case for 731 test code', () => {
      it('should return Tier 2 if 731T and 731A contain Positive', async () => {
        // given

        const resultData = {
          textualNumericResult: '',
        };

        const resultGroup = [
          {
            testCode: '731T',
            textualNumericResult: 'Positive',
          },
          {
            testCode: '731C',
            textualNumericResult: 'Lorem ipsum dolor sit amet',
          },
          {
            testCode: '731A',
            textualNumericResult: 'Positive',
          },
        ];

        const rules = testRules.rulesFor731;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(2);
      });

      it('should not classify if 731T does not contain positive', async () => {
        // given

        const resultData = {
          textualNumericResult: '',
        };

        const resultGroup = [
          {
            testCode: '731T',
            textualNumericResult: 'Negative',
          },
          {
            testCode: '731C',
            textualNumericResult: 'Lorem ipsum dolor sit amet',
          },
          {
            testCode: '731A',
            textualNumericResult: 'Positive',
          },
        ];

        const rules = testRules.rulesFor731;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(0);
      });

      it('should not classify if 731A does not contain positive', async () => {
        // given

        const resultData = {
          textualNumericResult: '',
        };

        const resultGroup = [
          {
            testCode: '731T',
            textualNumericResult: 'Positive',
          },
          {
            testCode: '731C',
            textualNumericResult: 'Lorem ipsum dolor sit amet',
          },
          {
            testCode: '731A',
            textualNumericResult: 'Negative',
          },
        ];

        const rules = testRules.rulesFor731;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(0);
      });
    });

    describe('Case for 767 test code', () => {
      it('should return Tier 4 for Rule#2 if Female and age is between 12-55', async () => {
        // given

        const resultData = {
          collectionDateTime: 202102201010,
          requisitionDob: '200202020000',
          textualNumericResult: 'Streptococcus agalactiae',
          compoundTestCode: '767',
          requisitionGender: 'F',
          resultName: 'Isolate',
        };

        const resultGroup = [{}];

        const rules = testRules.rulesFor767T4;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(4);
      });

      it('should return Tier 4 for Rule#1 if Isolate is Neisseria gonorrhoeae', async () => {
        // given

        const resultData = {
          resultName: 'Isolate',
          textualNumericResult: 'Neisseria gonorrhoeae',
          requisitionGender: 'F',
          collectionDateTime: 202102201010,
          requisitionDob: '200202020000',
        };

        const resultGroup = [{}];

        const rules = testRules.rulesFor767T4;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(4);
      });

      it('should return Tier 3 for Rule#3 if Isolate or Gram Stain and result is Methicillin or Vancomycin', async () => {
        // given

        const resultData = {
          resultName: 'Isolate',
          textualNumericResult: 'Methicillin',
        };

        const resultGroup = [{}];

        const rules = testRules.rulesFor767T3;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(3);
      });
    });
  });

  describe('method: getExceptionTier()', () => {
    it('should keep given test in Tier 4 even if having a Custom Tier 3', async () => {
      // given

      const resultData = {
        testCode: '124',
        compoundTestCode: '124',
      };

      const tiers: TestResultTiers = {
        highestTier: 3,
        customTier: 3,
        computedTier: 4,
        abnormalTier: 0,
      };

      const rules = testingExceptionRules.rulesFor124;

      // when
      const output = await getExceptionTier(resultData as ResultDataDTO, rules, tiers);

      // then
      expect(output).toBe(4);
    });
  });
});
