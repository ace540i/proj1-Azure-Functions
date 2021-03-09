import { IEngineRule } from '../../types';

// Testing rule for 124 (Magnesim):
// If result is (T4), and has a Custom Exception (T3); keep in T4

export const rulesFor124: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'computedTier',
          operator: 'equal',
          value: 4,
        },
        {
          fact: 'customTier',
          operator: 'equal',
          value: 3,
        },
      ],
    },
    event: {
      type: 'classify_tier4',
    },
  },
];
