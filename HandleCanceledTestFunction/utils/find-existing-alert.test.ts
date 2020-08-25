import * as findExistingAlert from './find-existing-alert';
import { ResultDataDTO } from '../../types';

const testItem = {
  requisitionId: '00001FS',
  patientId: '8000044444',
  accessionNo: '700111ZZZ',
  compoundTestCode: '762',
  testCode: '762D',
  testName: 'Culture, Stool',
  resultName: 'LEVOFLOXACIN',
  textualNumericResult: '<=1',
  orderMethod: 'HEMO',
};

const alertItem = {
  Id: 24,
  RequisitionId: '00001FS',
  AccessionNumber: '700111ZZZ',
  PatientId: '8000044444',
  PatientName: 'Jaylon Boyle IV',
  PatientType: 3,
  PatientGender: 2,
  PatientDOB: '196701010000',
  PatientSSN: '750230299',
  PatientMRN: '16406',
  PatientModality: 1,
  OrderTestCode: '762D',
  OrderTestName: 'Culture, Blood-2nd Set',
  OrderMethod: 'HEMO',
  AccessionStatus: 1,
  RequisitionStatus: 1,
  LabLocation: 1,
  HLABFacilityNumber: 'B121737',
  HLABFacilityAccountNumber: 'B121737W',
  ResultComments: '',
  ReportNotes: '',
  PhysicianNPI: '745419',
  PhysicianName: 'Laurine Boyle',
  SpecimenSource: 'Blood/Dialysis Bloodline',
  CallBackByTime: '0001-01-01T00:00:00.000Z',
  Tier: 0,
  QueueStatus: 0,
  PritnStatus: 0,
};

describe('Method: findExistingAlertForTestResult()', () => {
  it('should return null if mssql client got an error, is not connected or the alert is not found', async () => {
    const spy = jest.spyOn(findExistingAlert, 'findExistingAlertForTestResult').mockResolvedValue(null);

    const result = await findExistingAlert.findExistingAlertForTestResult(testItem as ResultDataDTO);

    expect(spy).toBeCalledWith(testItem as ResultDataDTO);
    expect(result).toBe(null);
  });

  it('should return object if the alert is found', async () => {
    const spy = jest.spyOn(findExistingAlert, 'findExistingAlertForTestResult').mockResolvedValue(alertItem);

    const result = await findExistingAlert.findExistingAlertForTestResult(testItem as ResultDataDTO);

    expect(spy).toBeCalledWith(testItem as ResultDataDTO);
    expect(result.RequisitionId).toBe(testItem.requisitionId);
    expect(result.AccessionNumber).toBe(testItem.accessionNo);
    expect(result.PatientId).toBe(testItem.patientId);
    expect(result.OrderTestCode).toBe(testItem.testCode);
    expect(result.OrderMethod).toBe(testItem.orderMethod);
  });
});
