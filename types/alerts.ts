import { IACTestResult } from '.';

export interface ICreateAlertDTO {
  requisitionId: string;
  accessionNumber: string;
  facilityId: string;
  patientId: string;
  patientName: string;
  patientType: number;
  patientPhone: string;
  patientGender: number;
  patientDOB: string;
  patientSSN: string;
  patientMRN: string;
  patientModality: number;
  orderTestCode: string;
  orderTestName: string;
  orderMethod: string;
  accessionStatus: number;
  requisitionStatus: number;
  labLocation: number;
  hlabFacilityNumber: string;
  hlabFacilityAccountNumber: string;
  resultComments: string;
  reportNotes: string;
  physicianNPI: string;
  physicianName: string;
  specimenSource: string;
  callBackByTime: string;
  tier: number;
  tags: string[];
  alertType: number;
  testResults: Array<IACTestResult>;
  classificationReason: string;
}

export interface IAlertDTO extends ICreateAlertDTO {
  id: string;
  printStatus: number;
  queueStatus: number;
  timeCreated: string;
}
