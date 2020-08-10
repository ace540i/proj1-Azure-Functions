import { PatientModalityEnum, GenderEnum, PatientTypeEnum } from '.';

export interface IPatientInformation {
  mrn: string;
  name: string;
  dob: string;
  modality: PatientModalityEnum;
  gender: GenderEnum;
  ssn: string;
  type: PatientTypeEnum;
}
