import { IPatientInformation, IACTestResult } from '.';

export interface IACAlert {
  setId?: number;
  requisitionId?: string;
  accessionNumber?: string;
  orderTestCode?: string;
  orderTestName?: string;
  orderMethod?: string;
  testResults?: Array<IACTestResult>;
  accessionStatus?: string;
  hlabFacilityNumber?: string;
  hlabFacilityAccountNumber?: string;
  patientInformation?: IPatientInformation;
  labLocation?: number;
  resultComments?: string;
  reportNotes?: string;
  physicianNPI?: string;
  physicianName?: string;
  specimenSource?: string;
}
