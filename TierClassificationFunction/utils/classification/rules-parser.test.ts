import * as testRules from '../testing-data/testing-classification-rules';
import * as testingExceptionRules from '../testing-data/testing-exception-rules';
import { getExceptionTier, getSubtestClassification } from './rules-parser';
import { ResultDataDTO } from '../../../types';
import { TestResultTiers } from './types';
import * as apiClient from '../../../services/api-client';
import * as facilitiesUtils from '../../../utils/facilities';

describe('Classification Methods', () => {
  describe('Method: getSubtestClassification()', () => {
    afterEach(() => {
      jest.clearAllMocks();
    });

    it('should return Tier 2 if result < 3', async () => {
      // given

      const resultData = {
        textualResultFull: '2.8',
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
        textualResultFull: '<3.0009',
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
        textualResultFull: '>2.1',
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
        textualResultFull: '7.1',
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
        textualResultFull: '< 7.1',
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
        textualResultFull: '>6.9999',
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
        textualResultFull: '3.05',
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
        textualResultFull: '<3.2',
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
        textualResultFull: '>3',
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
        textualResultFull: '6.4',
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
        textualResultFull: '<6.4',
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
        textualResultFull: '> 6.299',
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
          textualResultFull: '',
        };

        const resultGroup = [
          {
            resultTestCode: '731T',
            textualResultFull: 'Positive',
          },
          {
            resultTestCode: '731C',
            textualResultFull: 'Lorem ipsum dolor sit amet',
          },
          {
            resultTestCode: '731A',
            textualResultFull: 'Positive',
          },
        ] as ResultDataDTO[];

        const rules = testRules.rulesFor731;

        // when
        const output = await getSubtestClassification(resultData as ResultDataDTO, rules, resultGroup);

        // then
        expect(output).toBe(2);
      });

      it('should not classify if 731T does not contain positive', async () => {
        // given

        const resultData = {
          textualResultFull: '',
        };

        const resultGroup = [
          {
            resultTestCode: '731T',
            textualResultFull: 'Negative',
          },
          {
            resultTestCode: '731C',
            textualResultFull: 'Lorem ipsum dolor sit amet',
          },
          {
            resultTestCode: '731A',
            textualResultFull: 'Positive',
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
          textualResultFull: '',
        };

        const resultGroup = [
          {
            resultTestCode: '731T',
            textualResultFull: 'Positive',
          },
          {
            resultTestCode: '731C',
            textualResultFull: 'Lorem ipsum dolor sit amet',
          },
          {
            resultTestCode: '731A',
            textualResultFull: 'Negative',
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
          collectionDateTime: '2021-02-20T10:10:00.000Z',
          patientDob: '2002-02-02T00:00:00.000Z',
          textualResultFull: 'Streptococcus agalactiae',
          orderTestCode: '767',
          gender: 'F',
          resultTestName: 'Isolate',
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
          resultTestName: 'Isolate',
          textualResultFull: 'Neisseria gonorrhoeae',
          gender: 'F',
          collectionDateTime: '2021-02-20T10:10.000Z',
          patientDob: '2002-02-02T00:00.000Z',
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

      it('should return Tier 2 for Rule#2 if Negative result and part of custom corporations', async () => {
        const mock: any = Promise.resolve(true);
        const mockAcronyms: string[] = ['Azura', 'FMC'];

        const spyBelongsToCorporations = jest.spyOn(apiClient, 'belongsToCorporations').mockReturnValue(mock);
        jest.spyOn(facilitiesUtils, 'inclusionCorporationsAcronymsList').mockReturnValue(mockAcronyms);

        const resultData = {
          patientType: 'SF',
          resultTestCode: 'RZ83',
          textualResultFull: 'Negative',
          hlabNumber: 'A101789',
        };

        const resultGroup = [{}];
        const rules = testRules.rulesForCovidStaffNegReport;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(2);
        expect(spyBelongsToCorporations).toHaveBeenCalledTimes(1);
      });

      it('should return Tier 0 if Negative results and no custom corporation', async () => {
        const mock: any = Promise.resolve(false);
        const mockAcronyms: string[] = [];

        const spyBelongsToCorporations = jest.spyOn(apiClient, 'belongsToCorporations').mockReturnValue(mock);
        jest.spyOn(facilitiesUtils, 'inclusionCorporationsAcronymsList').mockReturnValue(mockAcronyms);

        const resultData = {
          patientType: 'SF',
          resultTestCode: 'RZ83',
          textualResultFull: 'Negative',
          hlabNumber: 'A101789',
        };

        const resultGroup = [{}];
        const rules = testRules.rulesForCovidStaffNegReport;

        // when
        const output = await getSubtestClassification(
          resultData as ResultDataDTO,
          rules,
          resultGroup as ResultDataDTO[],
        );

        // then
        expect(output).toBe(0);
        expect(spyBelongsToCorporations).not.toHaveBeenCalled();
      });

      it('should return Tier 3 for Rule#3 if Isolate or Gram Stain and result is Methicillin or Vancomycin', async () => {
        // given

        const resultData = {
          resultTestName: 'Isolate',
          textualResultFull: 'Methicillin',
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
        resultTestCode: '124',
        orderTestCode: '124',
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
