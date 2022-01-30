import { TopLevelCondition } from 'json-rules-engine';

export interface IClassificationRule {
  id: number;
  facilityType: number;
  patientType: number;
  resultTestCode: string;
  codeType: string;
  testStatus: number;
  tier: number;
  priority: number;
  ruleJson: string;
  notes: string;
  timeCreated: string;
  createdBy: string;
  lastUpdatedTime: string;
  lastUpdatedBy: string;
}

export interface IEngineRule {
  name?: string;
  conditions: TopLevelCondition;
  event: {
    type: TClassificationEventType;
  };
}

export interface ITierAlertType {
  tier: number;
  alertType: number;
}
export type TClassificationEventType =
  | 'classify_tier1'
  | 'classify_tier2'
  | 'classify_tier3'
  | 'classify_tier4'
  | 'classify_tier5';

export enum FacilityTypeEnum {
  UNDEFINED,
  INTERNAL,
  EXTERNAL,
  STUDY,
}

export enum TestStatusEnum {
  INACTIVE,
  ACTIVE,
}

export enum PatientTypeEnum {
  UNDEFINED = 0,
  AC = 1,
  ES = 2,
  EN = 3,
  NE = 4,
  PO = 5,
  CK = 6,
  CO = 7,
  EM = 8,
  SF = 9,
  ST = 10,
}
