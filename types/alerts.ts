export interface ICreateAlertDTO {
  requisitionId: string;
  key: string;
  accessionNumber: string;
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
  reportNotes: string;
  physicianNPI: string;
  physicianName: string;
  specimenSource: string;
  callBackByTime: string;
  tier: number;
  tags: string[];
  alertType: number;
  classificationReason: string;
  queueStatus?: number;
}

export interface IAlertDataWithResults extends ICreateAlertDTO {
  testResults: Array<IACTestResult>;
}

export interface IIdentifiedAlertDataWithResults extends ICreateAlertDTO {
  testResults: Array<IACTestResult>;
  key: string;
}

export interface IAlertDTO extends ICreateAlertDTO {
  id: number;
  printStatus: number;
  queueStatus: number;
  timeCreated: string;
  historyEntries: AlertHistoryEntry[];
}

export interface AlertHistoryEntry {
  id: number;
  alertId: number;
  user: string;
  timeCreated: string;
  contactName: string;
  userNotes: string;
  callBackByTime: string;
  queueStatusReason: number;
  queueStatus: number;
}

export interface IACTestResult {
  performingLabId: string;
  resultTestCode: string;
  resultTestName: string;
  resultStatus: number;
  result: string;
  resultType: number;
  resultComments: string;
  units: string;
  referenceRange: string;
  abnormalFlag: number;
  reportNotes: string;
  specimenReceivedDateTime: string;
  collectionDateTime: string;
  releaseDateTime: string;
  lastUpdateTime: string;
  timeCreated: string;
}

export interface IAlertHistoryItemDTO {
  id: number;
  alertId: number;
  user: string;
  timeCreated: string;
  contactName: string | null;
  userNotes: string | null;
  callBackByTime: string | null;
  queueStatusReason: number;
  queueStatus: number;
}

export type ICreateAlertHistoryItemDTO = Omit<IAlertHistoryItemDTO, 'id' | 'timeCreated'>;

export interface ISavedTestResult extends IACTestResult {
  id: number;
}

export enum AlertTypesEnum {
  NORMAL,
  CORRECTED,
  CUSTOM,
  ABNORMAL,
}

// Abnormal flags that can classify for tiers
export enum AbnormalTiersEnum {
  AA = 2,
  AL = 2,
  AH = 2,
  EL = 3,
  EH = 3,
}

export enum QueueStatusEnum {
  CALL = 0,
  CALLBACK = 1,
  DONE = 2,
}
