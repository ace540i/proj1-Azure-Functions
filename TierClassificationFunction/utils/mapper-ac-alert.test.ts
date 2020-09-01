import { createAlertObjectFromResultItem } from './mapper-ac-alert';
import { ResultDataDTO, IACAlert } from '../../types';

const resultDataDTO = [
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
    units: 'EU/mL',
    referenceRange: '0.000-1.999',
    abnormalFlag: 'L',
    releaseDateTime: 1598540523,
    valueType: 'TX',
    resultStatus: 'I',
    performingLabId: 'SE',
    hlabFacilityNum: 'A114232',
    receivingFacility1: '1',
    receivingFacility2: '2',
    messageDateTime: '0001-01-01 00:00:00.0000000 +00:00',
    creationTime: '0001-01-01 00:00:00.0000000 +00:00',
    requisitionSsn: '0001-01-01 00:00:00.0000000 +00:00',
    mrn: '77098',
    patientName: 'Joe',
    requisitionDob: '196701010000',
    patientModality: 'CA',
    requisitionGender: 'M',
    requisitionStatus: '3',
    mci: 123,
    accessionStatus: '1',
    sessionId: 12344,
    bodyId: 1111,
    resultComments: '',
    collectionDateTime: 1598540523,
    lastUpdateTime: '0001-01-01 00:00:00.0000000 +00:00',
    reportNotes: null,
    patientType: 'ES',
    npi: '283037',
    orderingPhysicianName: 'Robert',
    etl: null,
    specimenReceiveDateTime: 1598540523,
    specimenSource: 'Fungal/Wound',
    eastWestFlag: 'SE',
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
    units: 'EU/mL',
    referenceRange: '0.000-1.999',
    abnormalFlag: 'L',
    releaseDateTime: 1598540523,
    valueType: 'TX',
    resultStatus: 'I',
    performingLabId: 'SE',
    hlabFacilityNum: 'A114232',
    receivingFacility1: '1',
    receivingFacility2: '2',
    messageDateTime: '0001-01-01 00:00:00.0000000 +00:00',
    creationTime: '0001-01-01 00:00:00.0000000 +00:00',
    requisitionSsn: '0001-01-01 00:00:00.0000000 +00:00',
    mrn: '77098',
    patientName: 'Joe',
    requisitionDob: '196701010000',
    patientModality: 'CA',
    requisitionGender: 'M',
    requisitionStatus: '3',
    mci: 123,
    accessionStatus: '1',
    sessionId: 12344,
    bodyId: 1111,
    resultComments: '',
    collectionDateTime: 1598540523,
    lastUpdateTime: '0001-01-01 00:00:00.0000000 +00:00',
    reportNotes: null,
    patientType: 'ES',
    npi: '283037',
    orderingPhysicianName: 'Robert',
    etl: null,
    specimenReceiveDateTime: 1598540523,
    specimenSource: 'Fungal/Wound',
    eastWestFlag: 'SE',
  },
] as ResultDataDTO[];

const alert: IACAlert = {
  setId: undefined,
  requisitionId: '00001FS',
  accessionNumber: '700111ZZZ',
  orderTestCode: '762',
  orderTestName: 'Culture, Stool',
  orderMethod: 'HEMO',
  accessionStatus: '1',
  hlabFacilityNumber: '1',
  hlabFacilityAccountNumber: '2',
  labLocation: 0,
  resultComments: '',
  reportNotes: null,
  physicianNPI: '283037',
  physicianName: 'Robert',
  specimenSource: 'Fungal/Wound',
  testResults: [
    {
      performingLabId: 'SE',
      resultTestCode: '762D',
      resultTestName: 'LEVOFLOXACIN',
      resultStatus: 1,
      result: '<=1',
      resultType: 1,
      resultComments: '',
      units: 'EU/mL',
      referenceRange: '0.000-1.999',
      abnormalFlag: 9,
      reportNotes: null,
      specimenReceivedDateTime: 1598540523,
      collectionDateTime: 1598540523,
      releaseDateTime: 1598540523,
      lastUpdatedDateTime: '0001-01-01 00:00:00.0000000 +00:00',
      messageReceivedDateTime: '0001-01-01 00:00:00.0000000 +00:00',
      timeCreated: '0001-01-01 00:00:00.0000000 +00:00',
    },
    {
      performingLabId: 'SE',
      resultTestCode: '762D',
      resultTestName: 'LEVOFLOXACIN',
      resultStatus: 1,
      result: '<=1',
      resultType: 1,
      resultComments: '',
      units: 'EU/mL',
      referenceRange: '0.000-1.999',
      abnormalFlag: 9,
      reportNotes: null,
      specimenReceivedDateTime: 1598540523,
      collectionDateTime: 1598540523,
      releaseDateTime: 1598540523,
      lastUpdatedDateTime: '0001-01-01 00:00:00.0000000 +00:00',
      messageReceivedDateTime: '0001-01-01 00:00:00.0000000 +00:00',
      timeCreated: '0001-01-01 00:00:00.0000000 +00:00',
    },
  ],
  patientInformation: {
    patientId: '8000044444',
    patientName: 'Joe',
    patientType: 5,
    patientGender: 1,
    patientDOB: '196701010000',
    patientSSN: '0001-01-01 00:00:00.0000000 +00:00',
    patientMRN: '77098',
    patientModality: 2,
  },
};

describe('Method: createAlertObjectFromResultItem()', () => {
  it('should return ACAlert', async () => {
    expect(createAlertObjectFromResultItem(resultDataDTO)).toMatchObject(alert);
  });

  it('should throw new error if the params is empty', async () => {
    expect(() => createAlertObjectFromResultItem([])).toThrowError('Result items is empty');
  });

  it('should return ACAlert with 2 test result', async () => {
    const result = createAlertObjectFromResultItem(resultDataDTO);
    expect(result).toMatchObject(alert);
    expect(result.testResults.length).toBe(2);
  });

  it('should return ACAlert with 1 test result', async () => {
    const copyDTP: ResultDataDTO[] = resultDataDTO;
    const copyAlert: IACAlert = alert;
    copyDTP.splice(0, 1);
    copyAlert.testResults = copyAlert.testResults.splice(0, 1);
    const result = createAlertObjectFromResultItem(copyDTP);
    expect(result).toMatchObject(copyAlert);
    expect(result.testResults.length).toBe(1);
  });
});
