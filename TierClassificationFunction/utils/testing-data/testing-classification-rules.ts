import { IEngineRule } from '../../types';

export const potassiumRules: IEngineRule[] = [
  {
    conditions: {
      any: [
        {
          fact: 'textualNumericResult',
          operator: 'lessThan',
          value: '3.0',
        },
        {
          fact: 'textualNumericResult',
          operator: 'greaterThan',
          value: '7.0',
        },
      ],
    },
    event: {
      type: 'classify_tier2',
    },
  },
  {
    conditions: {
      any: [
        {
          fact: 'textualNumericResult',
          operator: 'lessThan',
          value: '3.2',
        },
        {
          fact: 'textualNumericResult',
          operator: 'greaterThan',
          value: '6.3',
        },
      ],
    },
    event: {
      type: 'classify_tier3',
    },
  },
];

export const rulesFor731: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'resultGroupItem',
          params: {
            testCode: '731T',
          },
          path: 'textualNumericResult',
          operator: 'includes',
          value: 'Positive',
        },
        {
          fact: 'resultGroupItem',
          params: {
            testCode: '731A',
          },
          path: 'textualNumericResult',
          operator: 'includes',
          value: 'Positive',
        },
      ],
    },
    event: {
      type: 'classify_tier2',
    },
  },
];
