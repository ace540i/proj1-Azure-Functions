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
  {
    priority: 30,
    conditions: {
      all: [
        {
          fact: 'orderMethod',
          operator: 'notIn',
          value: ['MICRO'],
        },
      ],
    },
    event: {
      type: 'load',
    },
  },
];

const testItems: ResultDataDTO[] = [
  {
    setid: 1,
    textualNumericResult: 'CANCELLED',
    compoundTestCode: '123',
    testCode: '123',
    orderMethod: 'CHEM',
  },
  {
    setid: 2,
    compoundTestCode: '151R',
    testCode: '151R',
    textualNumericResult: 'abc',
    orderMethod: 'CHEM',
  },
  {
    setid: 3,
    textualNumericResult: 'CANCELLED',
    compoundTestCode: '456',
    testCode: '456',
    orderMethod: 'CHEM',
  },
  {
    setid: 4,
    compoundTestCode: '888',
    testCode: '888R',
    textualNumericResult: 'abc',
    orderMethod: 'CHEM',
  },
  {
    setid: 4,
    compoundTestCode: '889',
    testCode: '889R',
    textualNumericResult: 'abc',
    orderMethod: 'CHEM',
  },
  {
    setid: 1,
    compoundTestCode: 'SCSHM',
    testCode: 'SC2',
    testName: 'Slight Hemolysis',
    resultName: 'Slight Hemolysis',
    textualNumericResult: 'Specimen is slightly hemolyzed. Some test results may be affected.',
    orderMethod: 'CHEM',
  },
  {
    setid: 4,
    patientId: '123',
    compoundTestCode: '888',
    testCode: '888R',
    textualNumericResult: 'abc',
    orderMethod: 'CHEM',
    resultStatus: 'C',
    resultComments: 'The previously reported result of ...',
  },
  {
    setid: 4,
    patientId: '123',
    compoundTestCode: '889',
    testCode: '889R',
    textualNumericResult: 'abc',
    orderMethod: 'CHEM',
    resultStatus: 'C',
    resultComments: 'The previously reported result of ...',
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
      setid: 2,
      compoundTestCode: '151R',
      testCode: '151R',
      textualNumericResult: 'abc',
      orderMethod: 'CHEM',
    });

    expect(result.specimenConditions[0]).toEqual({
      setid: 1,
      compoundTestCode: 'SCSHM',
      testCode: 'SC2',
      testName: 'Slight Hemolysis',
      resultName: 'Slight Hemolysis',
      textualNumericResult: 'Specimen is slightly hemolyzed. Some test results may be affected.',
      orderMethod: 'CHEM',
    });

    expect(result.correctedResults).toEqual([
      {
        setid: 4,
        patientId: '123',
        compoundTestCode: '888',
        testCode: '888R',
        textualNumericResult: 'abc',
        orderMethod: 'CHEM',
        resultStatus: 'C',
        resultComments: 'The previously reported result of ...',
      },
      {
        setid: 4,
        patientId: '123',
        compoundTestCode: '889',
        testCode: '889R',
        textualNumericResult: 'abc',
        orderMethod: 'CHEM',
        resultStatus: 'C',
        resultComments: 'The previously reported result of ...',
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
          accessionNo: '60QS0916G',
          compoundTestCode: '750',
          orderMethod: 'MICRO',
          testCode: '750C',
          testName: 'Culture, Blood',
          resultName: 'GENTAMICIN',
          textualNumericResult: '<0.5',
          receivingFacility1: 'A100443',
        },
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNo: '60QS0916G',
          compoundTestCode: '750',
          orderMethod: 'MICRO',
          testCode: '750C',
          testName: 'Culture, Blood',
          resultName: 'Isolate #1',
          textualNumericResult: 'Gram Negative Bacilli Isolated',
          receivingFacility1: 'A100443',
        },
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNo: '60QS0916G',
          compoundTestCode: '750',
          orderMethod: 'MICRO',
          testCode: '750N',
          testName: 'Culture, Blood',
          resultName: 'Gram Stain from Blood Culture Bottle(s)',
          textualNumericResult: 'Gram Negative BacilliDetected in Aerobic and Anaerobic Bottles',
          receivingFacility1: 'A100443',
        },
      ];

      // when
      const result = await parseResults(testItems as ResultDataDTO[], actualLoadingRules as ILoadingRule[]);

      // then
      expect(result.eligibleTests.length).toBe(2);

      expect(result.eligibleTests).toEqual([
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNo: '60QS0916G',
          compoundTestCode: '750',
          orderMethod: 'MICRO',
          testCode: '750C',
          testName: 'Culture, Blood',
          resultName: 'Isolate #1',
          textualNumericResult: 'Gram Negative Bacilli Isolated',
          receivingFacility1: 'A100443',
        },
        {
          requisitionId: 'QS0916G',
          patientId: '8000401608',
          accessionNo: '60QS0916G',
          compoundTestCode: '750',
          orderMethod: 'MICRO',
          testCode: '750N',
          testName: 'Culture, Blood',
          resultName: 'Gram Stain from Blood Culture Bottle(s)',
          textualNumericResult: 'Gram Negative BacilliDetected in Aerobic and Anaerobic Bottles',
          receivingFacility1: 'A100443',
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
          accessionNo: 'ACC-123',
          compoundTestCode: '124',
          orderMethod: 'CHEM',
          testCode: '124',
          testName: 'Potassium',
          resultName: 'Potassium',
          textualNumericResult: 'PENDING',
          receivingFacility1: 'A100443',
        },
        // This one should be ignored due to testCode
        {
          requisitionId: 'REQ-222',
          patientId: 'PAT-123',
          accessionNo: 'ACC-123',
          compoundTestCode: '124',
          orderMethod: 'CHEM',
          testCode: '107J',
          testName: 'Calcium',
          resultName: 'Calcium',
          textualNumericResult: '2',
          receivingFacility1: 'A100443',
        },
        // This one should be ignored due to combination of test code and result
        {
          requisitionId: 'REQ-333',
          patientId: 'PAT-123',
          accessionNo: 'ACC-123',
          compoundTestCode: '710',
          orderMethod: 'CHEM',
          testCode: '710',
          testName: 'Random name',
          resultName: 'Amorphous Sediments',
          textualNumericResult: '2',
          receivingFacility1: 'A100443',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-444',
          patientId: 'PAT-444',
          accessionNo: 'ACC-444',
          compoundTestCode: '115',
          orderMethod: 'CHEM',
          testCode: '115',
          testName: 'Albumin',
          resultName: 'Albumin',
          textualNumericResult: '3',
          receivingFacility1: 'A100443',
        },
        // This one should be loaded
        {
          requisitionId: 'REQ-555',
          patientId: 'PAT-555',
          accessionNo: 'ACC-555',
          compoundTestCode: '106',
          orderMethod: 'CHEM',
          testCode: '106',
          testName: 'Bicarbonate',
          resultName: 'Bicarbonate',
          textualNumericResult: '30',
          receivingFacility1: 'A100443',
        },
      ];

      // when
      const result = await parseResults(testItems as ResultDataDTO[], actualLoadingRules as ILoadingRule[]);

      // then
      expect(result.eligibleTests.length).toBe(2);

      expect(result.eligibleTests).toEqual([
        {
          requisitionId: 'REQ-444',
          patientId: 'PAT-444',
          accessionNo: 'ACC-444',
          compoundTestCode: '115',
          orderMethod: 'CHEM',
          testCode: '115',
          testName: 'Albumin',
          resultName: 'Albumin',
          textualNumericResult: '3',
          receivingFacility1: 'A100443',
        },
        {
          requisitionId: 'REQ-555',
          patientId: 'PAT-555',
          accessionNo: 'ACC-555',
          compoundTestCode: '106',
          orderMethod: 'CHEM',
          testCode: '106',
          testName: 'Bicarbonate',
          resultName: 'Bicarbonate',
          textualNumericResult: '30',
          receivingFacility1: 'A100443',
        },
      ]);
    });
  });
});
