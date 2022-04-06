import { groupResults } from './group-results';
import { ResultDataDTO } from '../../types';

const testItems = [
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNumber: '600300999',
    orderTestCode: '750',
    resultTestCode: '750C',
    orderTestName: 'Culture, Blood',
    resultTestName: 'Isolate #1',
    textualResultFull: 'Yeast Isolated',
    testCategory: 'MICRO',
  },
  {
    requisitionId: '44K003D',
    patientId: '8000022222',
    accessionNumber: '500123AAA',
    orderTestCode: '747',
    resultTestCode: '747R',
    orderTestName: 'Culture, Throat',
    resultTestName: 'CLINDAMYCIN',
    textualResultFull: '>=8',
    testCategory: 'CHEM',
  },
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNumber: '600300999',
    orderTestCode: '750',
    resultTestCode: '750D',
    orderTestName: 'Culture, Blood',
    resultTestName: 'Isolate #2',
    textualResultFull: 'Gram Positive Cocci',
    testCategory: 'MICRO',
  },
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNumber: '600300999',
    orderTestCode: '750',
    resultTestCode: '750E',
    orderTestName: 'Culture, Blood',
    resultTestName: 'Culture Result',
    textualResultFull: 'No Aerobic or Anaerobic Growth after 5 Days of Incubation.',
    testCategory: 'MICRO',
  },
  {
    requisitionId: '03110XM',
    patientId: '8000011111',
    accessionNumber: '600300999',
    orderTestCode: '750',
    resultTestCode: '750R',
    orderTestName: 'Culture, Blood',
    resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
    textualResultFull: 'No Growth after 3 Days',
    testCategory: 'MICRO',
  },
  {
    requisitionId: '44K0045',
    patientId: '8000033333',
    accessionNumber: '500456BBB',
    orderTestCode: '749',
    resultTestCode: '749Z',
    orderTestName: 'Culture, Eye',
    resultTestName: 'ERYTHROMYCIN',
    textualResultFull: '>=5',
    testCategory: 'CHEM',
  },
  {
    requisitionId: '00001FS',
    patientId: '8000044444',
    accessionNumber: '700111ZZZ',
    orderTestCode: '762',
    resultTestCode: '762D',
    orderTestName: 'Culture, Stool',
    resultTestName: 'LEVOFLOXACIN',
    textualResultFull: '<=1',
    testCategory: 'HEMO',
  },
] as ResultDataDTO[];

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
          accessionNumber: '600300999',
          orderTestCode: '750',
          resultTestCode: '750C',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Isolate #1',
          textualResultFull: 'Yeast Isolated',
          testCategory: 'MICRO',
        },
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNumber: '600300999',
          orderTestCode: '750',
          resultTestCode: '750D',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Isolate #2',
          textualResultFull: 'Gram Positive Cocci',
          testCategory: 'MICRO',
        },
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNumber: '600300999',
          orderTestCode: '750',
          resultTestCode: '750E',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Culture Result',
          textualResultFull: 'No Aerobic or Anaerobic Growth after 5 Days of Incubation.',
          testCategory: 'MICRO',
        },
        {
          requisitionId: '03110XM',
          patientId: '8000011111',
          accessionNumber: '600300999',
          orderTestCode: '750',
          resultTestCode: '750R',
          orderTestName: 'Culture, Blood',
          resultTestName: 'Gram Stain from Blood Culture Bottle(s)',
          textualResultFull: 'No Growth after 3 Days',
          testCategory: 'MICRO',
        },
      ],
      [
        {
          requisitionId: '44K003D',
          patientId: '8000022222',
          accessionNumber: '500123AAA',
          orderTestCode: '747',
          resultTestCode: '747R',
          orderTestName: 'Culture, Throat',
          resultTestName: 'CLINDAMYCIN',
          textualResultFull: '>=8',
          testCategory: 'CHEM',
        },
      ],
      [
        {
          requisitionId: '44K0045',
          patientId: '8000033333',
          accessionNumber: '500456BBB',
          orderTestCode: '749',
          resultTestCode: '749Z',
          orderTestName: 'Culture, Eye',
          resultTestName: 'ERYTHROMYCIN',
          textualResultFull: '>=5',
          testCategory: 'CHEM',
        },
      ],
      [
        {
          requisitionId: '00001FS',
          patientId: '8000044444',
          accessionNumber: '700111ZZZ',
          orderTestCode: '762',
          resultTestCode: '762D',
          orderTestName: 'Culture, Stool',
          resultTestName: 'LEVOFLOXACIN',
          textualResultFull: '<=1',
          testCategory: 'HEMO',
        },
      ],
    ]);
  });
});
