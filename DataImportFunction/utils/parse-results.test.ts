import { ResultDataDTO } from '../../types';
import { parseResults } from './parse-results';
import { ILoadingRule } from '../types';

const testRules = [
  {
    priority: 5,
    conditions: {
      all: [
        {
          fact: 'compoundTestCode',
          operator: 'in',
          value: ['SCGH', 'SCIC', 'SCSHM'],
        },
      ],
    },
    event: {
      type: 'load-specimen-condition',
    },
  },
  {
    priority: 10,
    conditions: {
      all: [
        {
          fact: 'textualNumericResult',
          operator: 'in',
          value: ['CANCELLED', 'CANCELED'],
        },
      ],
    },
    event: {
      type: 'cancel',
    },
  },
  {
    priority: 20,
    conditions: {
      all: [
        {
          fact: 'testCode',
          operator: 'in',
          value: ['150R', '151R'],
        },
      ],
    },
    event: {
      type: 'ignore',
    },
  },
];

const testItems = [
  {
    setid: 1,
    textualNumericResult: 'CANCELLED',
    compoundTestCode: '123',
    testCode: '123',
  },
  {
    setid: 2,
    compoundTestCode: '151R',
    testCode: '151R',
    textualNumericResult: 'abc',
  },
  {
    setid: 3,
    textualNumericResult: 'CANCELLED',
    compoundTestCode: '456',
    testCode: '456',
  },
  {
    setid: 4,
    compoundTestCode: '888',
    testCode: '888R',
    textualNumericResult: 'abc',
  },
  {
    setid: 4,
    compoundTestCode: '889',
    testCode: '889R',
    textualNumericResult: 'abc',
  },
  {
    setid: 1,
    compoundTestCode: 'SCSHM',
    testCode: 'SC2',
    testName: 'Slight Hemolysis',
    resultName: 'Slight Hemolysis',
    textualNumericResult: 'Specimen is slightly hemolyzed. Some test results may be affected.',
  },
];

describe('Method: parseResults()', () => {
  it('should return classified results', async () => {
    // given : global testRules and testItems

    // when
    const result = await parseResults(testItems as ResultDataDTO[], testRules as ILoadingRule[]);

    // then
    expect(typeof result).toBe('object');
    expect(Object.keys(result)).toEqual(['canceledTests', 'eligibleTests', 'nonEligibleTests', 'specimenConditions']);
    expect(result.canceledTests.length).toBe(2);
    expect(result.eligibleTests.length).toBe(2);
    expect(result.nonEligibleTests.length).toBe(1);
    expect(result.specimenConditions.length).toBe(1);

    expect(result.nonEligibleTests[0]).toEqual({
      setid: 2,
      compoundTestCode: '151R',
      testCode: '151R',
      textualNumericResult: 'abc',
    });

    expect(result.specimenConditions[0]).toEqual({
      setid: 1,
      compoundTestCode: 'SCSHM',
      testCode: 'SC2',
      testName: 'Slight Hemolysis',
      resultName: 'Slight Hemolysis',
      textualNumericResult: 'Specimen is slightly hemolyzed. Some test results may be affected.',
    });
  });
});
