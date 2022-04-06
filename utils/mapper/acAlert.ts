import { MapperObject } from '.';
import {
  GenderValues,
  LocationValues,
  PatientModalityValues,
  PatientTypeValues,
  ResultStatusValues,
} from '../../types';
import { getAlertUniqueKey, IUniqueAkertKeyParameters } from '../alerts';
import { enumValueToIndex } from '../enumArray';

export const mappingACAlert: MapperObject = {
  key: (data: Record<string, any>): string => getAlertUniqueKey(data as IUniqueAkertKeyParameters),
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNumber',
  patientId: 'patientId',
  patientName: 'patientName',
  patientType: (data: Record<string, any>): number => enumValueToIndex(PatientTypeValues, data.patientType),
  patientPhone: 'patientHomePhone',
  patientGender: (data: Record<string, any>): number => enumValueToIndex(GenderValues, data.gender),
  patientDOB: 'patientDob',
  patientSSN: 'ssn',
  patientMRN: 'externalMrn',
  patientModality: (data: Record<string, any>): number => enumValueToIndex(PatientModalityValues, data.modalityCode),
  orderTestCode: 'orderTestCode',
  orderTestName: 'orderTestName',
  orderMethod: 'testCategory',
  accessionStatus: (data: Record<string, any>): number =>
    enumValueToIndex(ResultStatusValues, data.accessionLevelStatus),
  requisitionStatus: (data: Record<string, any>): number =>
    enumValueToIndex(ResultStatusValues, data.requisitionStatus),
  labLocation: (data: Record<string, any>): number => enumValueToIndex(LocationValues, data.eastWestFlag),
  hlabFacilityNumber: 'hlabNumber',
  hlabFacilityAccountNumber: 'accountNumber',
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  physicianNPI: (data: Record<string, any>): string =>
    data.orderingPhysicianNpi ? data.orderingPhysicianNpi.toString() : null,
  physicianName: 'orderingPhysicianName',
  specimenSource: 'specimenMethodDesc',
  alertType: (): number => 0, // TODO: in a next story, handle corrected and custom alerts
};
