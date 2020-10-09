import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import {
  LocationValues,
  ResultStatusValues,
  PatientTypeValues,
  GenderValues,
  PatientModalityValues,
} from '../../types';

export const mappingACAlert: MapperObject = {
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNo',
  facilityId: 'receivingFacility1',
  patientId: 'patientId',
  patientName: 'patientName',
  patientType: (data: Record<string, any>): number => enumValueToIndex(PatientTypeValues, data.patientType),
  patientPhone: (): string => '', // We leave it blank intentionally for now
  patientGender: (data: Record<string, any>): number => enumValueToIndex(GenderValues, data.requisitionGender),
  patientDOB: 'requisitionDob',
  patientSSN: 'requisitionSsn',
  patientMRN: 'mrn',
  patientModality: (data: Record<string, any>): number => enumValueToIndex(PatientModalityValues, data.patientModality),
  orderTestCode: 'compoundTestCode',
  orderTestName: 'testName',
  orderMethod: 'orderMethod',
  accessionStatus: (data: Record<string, any>): number => enumValueToIndex(ResultStatusValues, data.accessionStatus),
  requisitionStatus: (data: Record<string, any>): number =>
    enumValueToIndex(ResultStatusValues, data.requisitionStatus),
  labLocation: (data: Record<string, any>): number => enumValueToIndex(LocationValues, data.eastWestFlag),
  hlabFacilityNumber: 'receivingFacility1',
  hlabFacilityAccountNumber: 'receivingFacility2',
  resultComments: 'resultComments',
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  physicianNPI: 'npi',
  physicianName: 'orderingPhysicianName',
  specimenSource: 'specimenSource',
  alertType: (): number => 0, // TODO: in a next story, handle corrected and custom alerts
};
