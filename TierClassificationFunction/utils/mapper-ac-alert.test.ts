import { createAlertObjectFromResultItem } from './mapper-ac-alert';
import { ResultDataDTO, IAlertDataWithResults } from '../../types';
import dataDTO from '../utils/testing-data/testing-resultset.json';

const resultDataDTO = (dataDTO as unknown) as ResultDataDTO[];

const alert: Partial<IAlertDataWithResults> = {
  requisitionId: 'REQ1234',
  accessionNumber: 'ACC00987',
  orderTestCode: '250',
  orderTestName: 'Potassium',
  orderMethod: 'CHEM',
  accessionStatus: 2,
  requisitionStatus: 4,
  hlabFacilityNumber: 'A103770',
  hlabFacilityAccountNumber: '12870W',
  labLocation: 1,
  reportNotes: '',
  physicianNPI: '1801864020',
  physicianName: 'DHINDSA, HARPREET, S',
  specimenSource: 'Serum',
  alertType: 0,
  patientId: 'PAT4567',
  patientName: 'WTEST211387, CAPRI',
  patientType: 1,
  patientGender: 2,
  patientPhone: '(123)-123-1234',
  patientDOB: '1948-12-13T00:00:00.000Z',
  patientSSN: '000211387',
  patientMRN: '6300143997',
  patientModality: 7,
  testResults: [
    {
      performingLabId: null,
      resultTestCode: '250C',
      resultTestName: 'Potassium',
      resultStatus: 4,
      result: '3.1',
      resultType: 5,
      resultComments: null,
      units: null,
      referenceRange: null,
      abnormalFlag: 0,
      reportNotes: '',
      specimenReceivedDateTime: '2020-09-01T01:00:00.000Z',
      collectionDateTime: '2020-09-01T01:00:00.000Z',
      releaseDateTime: '2020-09-04T23:01:00.000Z',
      lastUpdateTime: '2020-09-05T02:06:46.000Z',
      timeCreated: '2020-09-05T02:01:15.000Z',
    },
    {
      performingLabId: null,
      resultTestCode: '250C',
      resultTestName: 'Potassium',
      resultStatus: 4,
      result: '3.1',
      resultType: 5,
      resultComments: null,
      units: null,
      referenceRange: null,
      abnormalFlag: 0,
      reportNotes: '',
      specimenReceivedDateTime: '2020-09-01T01:00:00.000Z',
      collectionDateTime: '2020-09-01T01:00:00.000Z',
      releaseDateTime: '2020-09-04T23:01:00.000Z',
      lastUpdateTime: '2020-09-05T02:06:46.000Z',
      timeCreated: '2020-09-05T02:01:15.000Z',
    },
  ],
};

describe('Method: createAlertObjectFromResultItem()', () => {
  it('should throw new error if the params is empty', async () => {
    expect(() => createAlertObjectFromResultItem([])).toThrowError('Result items is empty');
  });

  it('should return ACAlert with 2 test result', async () => {
    resultDataDTO.push(resultDataDTO[0]);

    const result = createAlertObjectFromResultItem(resultDataDTO);

    expect(result).toMatchObject(alert);
    expect(result.testResults.length).toBe(2);
  });

  it('should return ACAlert with 1 test result', async () => {
    const copyDTP: ResultDataDTO[] = resultDataDTO;
    const copyAlert: Partial<IAlertDataWithResults> = { ...alert };
    copyDTP.splice(0, 1);
    copyAlert.testResults = copyAlert.testResults.splice(0, 1);
    const result = createAlertObjectFromResultItem(copyDTP);
    expect(result).toMatchObject(copyAlert);
    expect(result.testResults.length).toBe(1);
  });

  it('should return ACAlert', async () => {
    expect(createAlertObjectFromResultItem(resultDataDTO)).toMatchObject(alert);
  });
});
