import { ResultDataDTO } from '../../types';
import { parseResults } from './parse-results';
import { ILoadingRule } from '../types';

const testRules = [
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
    testCode: '123',
  },
  {
    setid: 2,
    testCode: '151R',
    textualNumericResult: 'abc',
  },
  {
    setid: 3,
    textualNumericResult: 'CANCELLED',
    testCode: '456',
  },
  {
    setid: 4,
    testCode: '888R',
    textualNumericResult: 'abc',
  },
  {
    setid: 4,
    testCode: '889R',
    textualNumericResult: 'abc',
  },
];

describe('Method: parseResults()', () => {
  it('should return classified results', async () => {
    // given : global testRules and testItems

    // when
    const result = await parseResults(testItems as ResultDataDTO[], testRules as ILoadingRule[]);

    // then
    expect(typeof result).toBe('object');
    expect(Object.keys(result)).toEqual(['canceledTests', 'eligibleTests', 'nonEligibleTests']);
    expect(result.canceledTests.length).toBe(2);
    expect(result.eligibleTests.length).toBe(2);
    expect(result.nonEligibleTests.length).toBe(1);

    expect(result.nonEligibleTests[0]).toEqual({
      setid: 2,
      testCode: '151R',
      textualNumericResult: 'abc',
    });
  });
});
