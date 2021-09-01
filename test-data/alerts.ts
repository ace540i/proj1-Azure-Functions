import moment from 'moment';
import { IACTestResult, IAlertDataWithResults, ResultDataDTO } from '../types';

export const getResultDataDto = (): ResultDataDTO =>
  ({
    requisitionId: '00001FS',
    alertCallDataPk: 1,
    patientId: '8000044444',
    accessionNumber: '700111ZZZ',
    orderTestCode: '762',
    resultTestCode: '762D',
    orderTestName: 'Culture, Stool',
    resultTestName: 'LEVOFLOXACIN',
    textualResultFull: '<=1',
    testCategory: 'HEMO',
  } as ResultDataDTO);

export const getMicroResultDataDto = (): ResultDataDTO =>
  ({
    requisitionId: '00001FS',
    patientId: '8000044444',
    accessionNumber: '700111ZZZ',
    orderTestCode: '762',
    resultTestCode: '762D',
    orderTestName: 'Culture, Stool',
    resultTestName: 'LEVOFLOXACIN',
    textualResultFull: '<=1',
    alertCallDataPk: 1,
    testCategory: 'micro',
  } as ResultDataDTO);

export const getAlertDataWithTestResults = (): IAlertDataWithResults => ({
  key: '1',
  requisitionId: 'REQ1234',
  accessionNumber: 'ACC00987',
  orderTestCode: '250',
  orderTestName: 'Potassium',
  orderMethod: 'CHEM',
  accessionStatus: 2,
  requisitionStatus: 2,
  hlabFacilityNumber: 'A103770',
  hlabFacilityAccountNumber: '12870W',
  labLocation: 1,
  reportNotes: '',
  physicianNPI: '1801864020',
  physicianName: 'DHINDSA, HARPREET, S',
  specimenSource: 'Serum',
  patientId: 'PAT4567',
  patientName: 'WTEST211387, CAPRI',
  patientType: 2,
  patientGender: 2,
  patientDOB: '1948-12-13T00:00.000Z',
  patientSSN: '000211387',
  patientMRN: '6300143997',
  patientPhone: '',
  patientModality: 2,
  callBackByTime: '',
  tier: 1,
  alertType: 1,
  classificationReason: '',
  tags: [],
  testResults: [getTestResult()],
});

export const getTestResult = (): IACTestResult => ({
  performingLabId: 'labId',
  resultTestCode: '200C',
  resultTestName: 'hemoglobin',
  resultStatus: 1,
  result: '1.0',
  resultType: 2,
  resultComments: 'this is a comment',
  units: 'g/l',
  referenceRange: '1.0-3.20',
  abnormalFlag: -1,
  reportNotes: 'NTS',
  specimenReceivedDateTime: moment().toISOString(),
  collectionDateTime: moment().toISOString(),
  releaseDateTime: moment().toISOString(),
  lastUpdateTime: moment().toISOString(),
  timeCreated: moment().toISOString(),
});
