import { LocationEnum, StatusEnum, IPatientInformation, ITestResult } from '.';

export interface IACTestResult {
  setId?: number;
  requisitionId?: number;
  parentId?: string;
  accessionNumber?: string;
  compoundTestCode?: string;
  testResults?: Array<ITestResult>;
  hlabFacilityNumber?: string;
  receivingFacility1?: string;
  receivingFacility2?: string;
  patientInformation?: IPatientInformation;
  location?: LocationEnum;
  requisitionStatus?: StatusEnum;
  accessionStatus?: StatusEnum;
  npi?: string;
  physicianName?: string;
  orderMethod?: string;
  specimentSource?: string;
}
