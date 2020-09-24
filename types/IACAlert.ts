import { IACTestResult } from '.';

export interface IACAlert {
  setId?: number;
  requisitionId?: string;
  accessionNumber?: string;
  orderTestCode?: string;
  orderTestName?: string;
  orderMethod?: string;
  testResults?: Array<IACTestResult>;
  accessionStatus?: number;
  hlabFacilityNumber?: string;
  hlabFacilityAccountNumber?: string;
  labLocation?: number;
  resultComments?: string;
  reportNotes?: string;
  physicianNPI?: string;
  physicianName?: string;
  specimenSource?: string;
  requisitionStatus?: number;
  tier?: number;
  resultStatus?: number;
  patientId: string;
  patientName: string;
  patientType: number;
  patientGender: number;
  patientDOB: string;
  patientSSN: string;
  patientMRN: string;
  patientModality: number;
  tags?: string[];
}
