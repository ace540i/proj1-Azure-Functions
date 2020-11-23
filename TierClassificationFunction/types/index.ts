import { TopLevelCondition } from 'json-rules-engine';

export interface IClassificationRule {
  id: number;
  facilityType: number;
  patientType: number;
  resultTestCode: string;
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
export type TClassificationEventType = 'classify_tier1' | 'classify_tier2' | 'classify_tier3' | 'classify_tier4';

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
  UNDEFINED,
  ACUTE,
  AL,
  ESRD,
  ENVIRONMENTAL_MICRO,
  ENVIRONMENTAL,
  CORRECTIONS,
  CKD,
  STAFF,
  NON_ESRD,
  STUDY,
  PHYSICIAN_OFFICE,
}
