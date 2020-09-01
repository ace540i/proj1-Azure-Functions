import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { PatientModalityValues, GenderValues, PatientTypeValues } from '../../types';

export const mappingIPatientInformation: MapperObject = {
  patientId: 'patientId',
  patientName: 'patientName',
  patientType: (data: Record<string, any>): number => enumValueToIndex(PatientTypeValues, data.patientType),
  patientGender: (data: Record<string, any>): number => enumValueToIndex(GenderValues, data.requisitionGender),
  patientDOB: 'requisitionDob',
  patientSSN: 'requisitionSsn',
  patientMRN: 'mrn',
  patientModality: (data: Record<string, any>): number => enumValueToIndex(PatientModalityValues, data.patientModality),
};
