import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { LocationValues, StatusValues, PatientTypeValues, GenderValues, PatientModalityValues } from '../../types';
import { RequisitionStatusValues } from '../../types/RequisitionStatusEnum';

export const mappingACAlert: MapperObject = {
  setId: 'setid',
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNo',
  orderTestCode: 'compoundTestCode',
  orderTestName: 'testName',
  orderMethod: 'orderMethod',
  accessionStatus: (data: Record<string, any>): number =>
    enumValueToIndex(RequisitionStatusValues, data.accessionStatus),
  requisitionStatus: (data: Record<string, any>): number =>
    enumValueToIndex(RequisitionStatusValues, data.requisitionStatus),
  hlabFacilityNumber: 'receivingFacility1',
  hlabFacilityAccountNumber: 'receivingFacility2',
  labLocation: (data: Record<string, any>): number => enumValueToIndex(LocationValues, data.eastWestFlag),
  resultComments: 'resultComments',
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  physicianNPI: 'npi',
  physicianName: 'orderingPhysicianName',
  specimenSource: 'specimenSource',
  resultStatus: (data: Record<string, any>): number => enumValueToIndex(StatusValues, data.resultStatus),
  patientId: 'patientId',
  patientName: 'patientName',
  patientType: (data: Record<string, any>): number => enumValueToIndex(PatientTypeValues, data.patientType),
  patientGender: (data: Record<string, any>): number => enumValueToIndex(GenderValues, data.requisitionGender),
  patientDOB: 'requisitionDob',
  patientSSN: 'requisitionSsn',
  patientMRN: 'mrn',
  patientModality: (data: Record<string, any>): number => enumValueToIndex(PatientModalityValues, data.patientModality),
};
