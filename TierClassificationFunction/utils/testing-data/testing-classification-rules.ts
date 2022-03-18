import { IEngineRule } from '../../types';

export const potassiumRules: IEngineRule[] = [
  {
    conditions: {
      any: [
        {
          fact: 'textualResultFull',
          operator: 'lessThan',
          value: '3.0',
        },
        {
          fact: 'textualResultFull',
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
          fact: 'textualResultFull',
          operator: 'lessThan',
          value: '3.2',
        },
        {
          fact: 'textualResultFull',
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
            resultTestCode: '731T',
          },
          path: 'textualResultFull',
          operator: 'includes',
          value: 'Positive',
        },
        {
          fact: 'resultGroupItem',
          params: {
            resultTestCode: '731A',
          },
          path: 'textualResultFull',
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
              fact: 'resultTestName',
              operator: 'includes',
              value: 'Isolate',
            },
            {
              fact: 'textualResultFull',
              operator: 'includes',
              value: 'Neisseria gonorrhoeae',
            },
            {
              fact: 'textualResultFull',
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
              fact: 'textualResultFull',
              operator: 'includes',
              value: 'Streptococcus agalactiae',
            },
            {
              fact: 'gender',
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

export const rulesForCovidStaffNegReport: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'isCovidStaffNegReportable',
          operator: 'equal',
          value: true,
        },
      ],
    },
    event: {
      type: 'classify_tier2',
    },
  },
];

export const rulesFor767T3: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'resultTestName',
          operator: 'includesOneOf',
          value: ['Gram Stain', 'Isolate'],
        },
        {
          fact: 'textualResultFull',
          operator: 'doesNotIncludeOneOf',
          value: ['No '],
        },
        {
          fact: 'textualResultFull',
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

export const rulesFor58: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'textualResultFull',
          operator: 'greaterThan',
          value: 8,
        },
      ],
    },
    event: {
      type: 'classify_tier2',
    },
  },
];
export const rulesFor851G: IEngineRule[] = [
  {
    conditions: {
      all: [
        {
          fact: 'textualResultFull',
          operator: 'greaterThanInclusive',
          value: 0.5,
        },
      ],
    },
    event: {
      type: 'classify_tier2',
    },
  },
];
