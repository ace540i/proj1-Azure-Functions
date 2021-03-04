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

export const rulesFor767T4: IEngineRule[] = [
  {
    conditions: {
      any: [
        {
          all: [
            {
              fact: 'resultName',
              operator: 'includes',
              value: 'Isolate',
            },
            {
              fact: 'textualNumericResult',
              operator: 'includes',
              value: 'Neisseria gonorrhoeae',
            },
            {
              fact: 'textualNumericResult',
              operator: 'doesNotIncludeOneOf',
              value: ['Negative', 'No ', 'not'],
            },
          ],
        },
        {
          all: [
            {
              fact: 'patientAge',
              operator: 'greaterThanInclusive',
              value: 12,
            },
            {
              fact: 'patientAge',
              operator: 'lessThanInclusive',
              value: 55,
            },
            {
              fact: 'textualNumericResult',
              operator: 'includes',
              value: 'Streptococcus agalactiae',
            },
            {
              fact: 'requisitionGender',
              operator: 'includes',
              value: 'F',
            },
          ],
        },
      ],
    },
    event: {
      type: 'classify_tier4',
    },
  },
];

export const rulesFor767T3: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'resultName',
          operator: 'includesOneOf',
          value: ['Gram Stain', 'Isolate'],
        },
        {
          fact: 'textualNumericResult',
          operator: 'doesNotIncludeOneOf',
          value: ['No '],
        },
        {
          fact: 'textualNumericResult',
          operator: 'includesOneOf',
          value: ['Methicillin', 'Vancomycin'],
        },
      ],
    },
    event: {
      type: 'classify_tier3',
    },
  },
];
