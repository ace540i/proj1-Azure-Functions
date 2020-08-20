import { groupResults } from './group-results';
import { ResultDataDTO } from '../../types';

const testItems = [
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNo: '600300999',
    compoundTestCode: '750',
    testCode: '750C',
    testName: 'Culture, Blood',
    resultName: 'Isolate #1',
    textualNumericResult: 'Yeast Isolated',
    orderMethod: 'MICRO',
  },
  {
    requisitionId: '44K003D',
    patientId: '8000022222',
    accessionNo: '500123AAA',
    compoundTestCode: '747',
    testCode: '747R',
    testName: 'Culture, Throat',
    resultName: 'CLINDAMYCIN',
    textualNumericResult: '>=8',
    orderMethod: 'CHEM',
  },
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNo: '600300999',
    compoundTestCode: '750',
    testCode: '750D',
    testName: 'Culture, Blood',
    resultName: 'Isolate #2',
    textualNumericResult: 'Gram Positive Cocci',
    orderMethod: 'MICRO',
  },
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNo: '600300999',
    compoundTestCode: '750',
    testCode: '750E',
    testName: 'Culture, Blood',
    resultName: 'Culture Result',
    textualNumericResult: 'No Aerobic or Anaerobic Growth after 5 Days of Incubation.',
    orderMethod: 'MICRO',
  },
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNo: '600300999',
    compoundTestCode: '750',
    testCode: '750R',
    testName: 'Culture, Blood',
    resultName: 'Gram Stain from Blood Culture Bottle(s)',
    textualNumericResult: 'No Growth after 3 Days',
    orderMethod: 'MICRO',
  },
  {
    requisitionId: '44K0045',
    patientId: '8000033333',
    accessionNo: '500456BBB',
    compoundTestCode: '749',
    testCode: '749Z',
    testName: 'Culture, Eye',
    resultName: 'ERYTHROMYCIN',
    textualNumericResult: '>=5',
    orderMethod: 'CHEM',
  },
  {
    requisitionId: '00001FS',
    patientId: '8000044444',
    accessionNo: '700111ZZZ',
    compoundTestCode: '762',
    testCode: '762D',
    testName: 'Culture, Stool',
    resultName: 'LEVOFLOXACIN',
    textualNumericResult: '<=1',
    orderMethod: 'HEMO',
  },
];

describe('Method: groupResults()', () => {
  it('should return results, grouped by requisition, patient, accession and compound', () => {
    // given : testItems defined above

    // when
    const output = groupResults(testItems as ResultDataDTO[]);

    // then
    expect(Array.isArray(output)).toBe(true);

    expect(output).toEqual([
      [
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNo: '600300999',
          compoundTestCode: '750',
          testCode: '750C',
          testName: 'Culture, Blood',
          resultName: 'Isolate #1',
          textualNumericResult: 'Yeast Isolated',
          orderMethod: 'MICRO',
        },
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNo: '600300999',
          compoundTestCode: '750',
          testCode: '750D',
          testName: 'Culture, Blood',
          resultName: 'Isolate #2',
          textualNumericResult: 'Gram Positive Cocci',
          orderMethod: 'MICRO',
        },
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNo: '600300999',
          compoundTestCode: '750',
          testCode: '750E',
          testName: 'Culture, Blood',
          resultName: 'Culture Result',
          textualNumericResult: 'No Aerobic or Anaerobic Growth after 5 Days of Incubation.',
          orderMethod: 'MICRO',
        },
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNo: '600300999',
          compoundTestCode: '750',
          testCode: '750R',
          testName: 'Culture, Blood',
          resultName: 'Gram Stain from Blood Culture Bottle(s)',
          textualNumericResult: 'No Growth after 3 Days',
          orderMethod: 'MICRO',
        },
      ],
      [
        {
          requisitionId: '44K003D',
          patientId: '8000022222',
          accessionNo: '500123AAA',
          compoundTestCode: '747',
          testCode: '747R',
          testName: 'Culture, Throat',
          resultName: 'CLINDAMYCIN',
          textualNumericResult: '>=8',
          orderMethod: 'CHEM',
        },
      ],
      [
        {
          requisitionId: '44K0045',
          patientId: '8000033333',
          accessionNo: '500456BBB',
          compoundTestCode: '749',
          testCode: '749Z',
          testName: 'Culture, Eye',
          resultName: 'ERYTHROMYCIN',
          textualNumericResult: '>=5',
          orderMethod: 'CHEM',
        },
      ],
      [
        {
          requisitionId: '00001FS',
          patientId: '8000044444',
          accessionNo: '700111ZZZ',
          compoundTestCode: '762',
          testCode: '762D',
          testName: 'Culture, Stool',
          resultName: 'LEVOFLOXACIN',
          textualNumericResult: '<=1',
          orderMethod: 'HEMO',
        },
      ],
    ]);
  });
});
