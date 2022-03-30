import { ResultDataDTO } from '../../types';
import { parseResults } from './parse-results';
import { ILoadingRule } from '../types';
import actualLoadingRules from '../rules/loading-rules.json';

const testRules = [
  {
    priority: 5,
    conditions: {
      all: [
        {
          fact: 'testCategory',
          operator: 'notIn',
          value: ['MICRO'],
        },
      ],
    },
    event: {
      type: 'load',
    },
  },
  {
    priority: 10,
    conditions: {
      all: [
        {
          fact: 'orderTestCode',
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
    priority: 20,
    conditions: {
      all: [
        {
          fact: 'textualResultFull',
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
    priority: 30,
    conditions: {
      all: [
        {
          fact: 'resultTestCode',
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

const testItems: ResultDataDTO[] = [
  // should be canceled
  {
    textualResultFull: 'CANCELLED',
    orderTestCode: '123',
    resultTestCode: '123',
    testCategory: 'CHEM',
  },
  {
    orderTestCode: '151R',
    resultTestCode: '151R',
    textualResultFull: 'abc',
    testCategory: 'CHEM',
  },
  // should be canceled
  {
    textualResultFull: 'CANCELLED',
    orderTestCode: '456',
    resultTestCode: '456',
    testCategory: 'CHEM',
  },
  {
    orderTestCode: '888',
    resultTestCode: '888R',
    textualResultFull: 'abc',
    testCategory: 'CHEM',
  },
  {
    orderTestCode: '889',
    resultTestCode: '889R',
    textualResultFull: 'abc',
    testCategory: 'CHEM',
  },
  {
    orderTestCode: 'SCSHM',
    resultTestCode: 'SC2',
    orderTestName: 'Slight Hemolysis',
    resultTestName: 'Slight Hemolysis',
    textualResultFull: 'Specimen is slightly hemolyzed. Some test results may be affected.',
    testCategory: 'CHEM',
  },
  // should be corrected (testCategory != MICRO)
  {
    patientId: '123',
    orderTestCode: '888',
    resultTestCode: '888R',
    textualResultFull: 'abc',
    testCategory: 'CHEM',
    resultStatus: 'C',
    resultComment: 'The previously reported result of ...',
  },
  // should be corrected (testCategory != MICRO)
  {
    patientId: '123',
    orderTestCode: '889',
    resultTestCode: '889R',
    textualResultFull: 'abc',
    testCategory: 'CHEM',
    resultStatus: 'C',
    resultComment: 'The previously reported result of ...',
  },
] as ResultDataDTO[];

describe('Method: parseResults()', () => {
  it('should return classified results', async () => {
    // given : global testRules and testItems

    // when
    const result = await parseResults(testItems as ResultDataDTO[], testRules as ILoadingRule[]);

    // then
    expect(typeof result).toBe('object');
    expect(Object.keys(result)).toEqual([
      'canceledTests',
      'eligibleTests',
      'nonEligibleTests',
      'specimenConditions',
      'correctedResults',
    ]);
    expect(result.canceledTests.length).toBe(2);
    expect(result.eligibleTests.length).toBe(2);
    expect(result.nonEligibleTests.length).toBe(1);
    expect(result.specimenConditions.length).toBe(1);
    expect(result.correctedResults.length).toBe(2);

    expect(result.nonEligibleTests[0]).toEqual({
      orderTestCode: '151R',
      resultTestCode: '151R',
      textualResultFull: 'abc',
      testCategory: 'CHEM',
    });

    expect(result.specimenConditions[0]).toEqual({
      orderTestCode: 'SCSHM',
      resultTestCode: 'SC2',
      orderTestName: 'Slight Hemolysis',
      resultTestName: 'Slight Hemolysis',
      textualResultFull: 'Specimen is slightly hemolyzed. Some test results may be affected.',
      testCategory: 'CHEM',
    });

    expect(result.correctedResults).toEqual([
      {
        patientId: '123',
        orderTestCode: '888',
        resultTestCode: '888R',
        textualResultFull: 'abc',
        testCategory: 'CHEM',
        resultStatus: 'C',
        resultComment: 'The previously reported result of ...',
      },
      {
        patientId: '123',
        orderTestCode: '889',
        resultTestCode: '889R',
        textualResultFull: 'abc',
        testCategory: 'CHEM',
        resultStatus: 'C',
        resultComment: 'The previously reported result of ...',
      },
    ]);
  });

  describe('Testing with actual rules file', () => {
    it('should not load sensitivities for MICRO tests', async () => {
      // given

      const testItems = [
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNumber: '60QS0916G',
          orderTestCode: '750',
          testCategory: 'MICRO',
          resultTestCode: '750C',
          orderTestName: 'Culture, Blood',
          resultTestName: 'GENTAMICIN',
          textualResultFull: '<0.5',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNumber: '60QS0916G',
          orderTestCode: '750',
          testCategory: 'MICRO',
          resultTestCode: '750C',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Isolate #1',
          textualResultFull: 'Gram Negative Bacilli Isolated',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNumber: '60QS0916G',
          orderTestCode: '750',
          testCategory: 'MICRO',
          resultTestCode: '750N',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'Gram Negative BacilliDetected in Aerobic and Anaerobic Bottles',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ] as ResultDataDTO[];

      // when
      const result = await parseResults(testItems, actualLoadingRules as ILoadingRule[]);

      // then
      expect(result.eligibleTests.length).toBe(2);

      expect(result.eligibleTests).toEqual([
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNumber: '60QS0916G',
          orderTestCode: '750',
          testCategory: 'MICRO',
          resultTestCode: '750C',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Isolate #1',
          textualResultFull: 'Gram Negative Bacilli Isolated',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNumber: '60QS0916G',
          orderTestCode: '750',
          testCategory: 'MICRO',
          resultTestCode: '750N',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'Gram Negative BacilliDetected in Aerobic and Anaerobic Bottles',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ]);
    });

    it('should load non-micro tests if no ignore rule applies', async () => {
      // given

      const testItems = [
        // This one should be ignored due to PENDING status
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '124',
          testCategory: 'CHEM',
          resultTestCode: '124',
          orderTestName: 'Potassium',
          resultTestName: 'Potassium',
          textualResultFull: 'PENDING',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-222',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '851D',
          testCategory: 'CHEM',
          resultTestCode: '851M',
          orderTestName: 'Calcium',
          resultTestName: 'Calcium',
          textualResultFull: '2',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-223',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '851D',
          testCategory: 'MICRO',
          resultTestCode: '851M',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-224',
          patientId: 'PAT-124',
          accessionNumber: 'ACC-124',
          orderTestCode: '736',
          testCategory: 'MICRO',
          resultTestCode: '736N',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-333',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '710',
          testCategory: 'CHEM',
          resultTestCode: '710',
          orderTestName: 'Random name',
          resultTestName: 'Amorphous Sediments',
          textualResultFull: '2',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-444',
          patientId: 'PAT-444',
          accessionNumber: 'ACC-444',
          orderTestCode: '115',
          testCategory: 'CHEM',
          resultTestCode: '115',
          orderTestName: 'Albumin',
          resultTestName: 'Albumin',
          textualResultFull: '3',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-555',
          patientId: 'PAT-555',
          accessionNumber: 'ACC-555',
          orderTestCode: '106',
          testCategory: 'CHEM',
          resultTestCode: '106',
          orderTestName: 'Bicarbonate',
          resultTestName: 'Bicarbonate',
          textualResultFull: '30',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ] as ResultDataDTO[];

      // when
      const result = await parseResults(testItems, actualLoadingRules as ILoadingRule[]);

      // then
      expect(result.eligibleTests.length).toBe(3);

      expect(result.eligibleTests).toEqual([
        {
          requisitionId: 'REQ-224',
          patientId: 'PAT-124',
          accessionNumber: 'ACC-124',
          orderTestCode: '736',
          testCategory: 'MICRO',
          resultTestCode: '736N',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-444',
          patientId: 'PAT-444',
          accessionNumber: 'ACC-444',
          orderTestCode: '115',
          testCategory: 'CHEM',
          resultTestCode: '115',
          orderTestName: 'Albumin',
          resultTestName: 'Albumin',
          textualResultFull: '3',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-555',
          patientId: 'PAT-555',
          accessionNumber: 'ACC-555',
          orderTestCode: '106',
          testCategory: 'CHEM',
          resultTestCode: '106',
          orderTestName: 'Bicarbonate',
          resultTestName: 'Bicarbonate',
          textualResultFull: '30',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ]);
    });

    it('should not load tests with test codes in tuple exclusions code list', async () => {
      // given

      const testItems = [
        // This one should be ignored due to PENDING status
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '124',
          testCategory: 'CHEM',
          resultTestCode: '124',
          orderTestName: 'Potassium',
          resultTestName: 'Potassium',
          textualResultFull: 'PENDING',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-222',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '851D',
          testCategory: 'CHEM',
          resultTestCode: '851M',
          orderTestName: 'Calcium',
          resultTestName: 'Calcium',
          textualResultFull: '2',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-223',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '331',
          testCategory: 'MICRO',
          resultTestCode: 'P102',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result in isLoadTestCodeExcluded customFact
        {
          requisitionId: 'REQ-224',
          patientId: 'PAT-124',
          accessionNumber: 'ACC-124',
          orderTestCode: '331',
          testCategory: 'MICRO',
          resultTestCode: 'P102',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-333',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '331',
          testCategory: 'CHEM',
          resultTestCode: 'P102',
          orderTestName: 'Random name',
          resultTestName: 'Amorphous Sediments',
          textualResultFull: '2',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-444',
          patientId: 'PAT-444',
          accessionNumber: 'ACC-444',
          orderTestCode: '115',
          testCategory: 'CHEM',
          resultTestCode: '115',
          orderTestName: 'Albumin',
          resultTestName: 'Albumin',
          textualResultFull: '3',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-555',
          patientId: 'PAT-555',
          accessionNumber: 'ACC-555',
          orderTestCode: '106',
          testCategory: 'CHEM',
          resultTestCode: '106',
          orderTestName: 'Bicarbonate',
          resultTestName: 'Bicarbonate',
          textualResultFull: '30',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ] as ResultDataDTO[];

      // when
      const result = await parseResults(testItems, actualLoadingRules as ILoadingRule[]);

      // then
      expect(result.nonEligibleTests.length).toBe(5);
      expect(result.eligibleTests.length).toBe(2);

      expect(result.nonEligibleTests).toEqual([
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '124',
          testCategory: 'CHEM',
          resultTestCode: '124',
          orderTestName: 'Potassium',
          resultTestName: 'Potassium',
          textualResultFull: 'PENDING',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-222',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '851D',
          testCategory: 'CHEM',
          resultTestCode: '851M',
          orderTestName: 'Calcium',
          resultTestName: 'Calcium',
          textualResultFull: '2',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-223',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '331',
          testCategory: 'MICRO',
          resultTestCode: 'P102',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-224',
          patientId: 'PAT-124',
          accessionNumber: 'ACC-124',
          orderTestCode: '331',
          testCategory: 'MICRO',
          resultTestCode: 'P102',
          orderTestName: 'Culture, PD Fluid Aer T Anaer W/Gr Stain',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'Positive',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-333',
          patientId: 'PAT-123',
          accessionNumber: 'ACC-123',
          orderTestCode: '331',
          testCategory: 'CHEM',
          resultTestCode: 'P102',
          orderTestName: 'Random name',
          resultTestName: 'Amorphous Sediments',
          textualResultFull: '2',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ]);

      expect(result.eligibleTests).toEqual([
        {
          requisitionId: 'REQ-444',
          patientId: 'PAT-444',
          accessionNumber: 'ACC-444',
          orderTestCode: '115',
          testCategory: 'CHEM',
          resultTestCode: '115',
          orderTestName: 'Albumin',
          resultTestName: 'Albumin',
          textualResultFull: '3',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
        {
          requisitionId: 'REQ-555',
          patientId: 'PAT-555',
          accessionNumber: 'ACC-555',
          orderTestCode: '106',
          testCategory: 'CHEM',
          resultTestCode: '106',
          orderTestName: 'Bicarbonate',
          resultTestName: 'Bicarbonate',
          textualResultFull: '30',
          hlabNumber: 'A100443',
          patientType: 'SF',
        },
      ]);
    });
  });
});
