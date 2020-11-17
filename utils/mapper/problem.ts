import { enumValueToIndex } from '../enumArray';
import { PatientModalityValues, PatientTypeValues, ProblemTypesValues, HubLocationValues } from '../../types';

export const mappingProblem = {
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNumber',
  patientId: 'hlabPatientId',
  patientName: 'patientName',
  patientModality: (data: Record<string, any>): number => enumValueToIndex(PatientModalityValues, data.modalityCode),
  patientType: (data: Record<string, any>): number => enumValueToIndex(PatientTypeValues, data.patientType),
  problemType: (data: Record<string, any>): number => enumValueToIndex(ProblemTypesValues, data.problemTypeCode),
  problemTypeName: 'problemTypeName',
  orderTestCode: 'orderTestCode',
  orderTestName: 'orderTestName',
  testComment: 'testComment',
  hlabFacilityNumber: 'hlabFacilityNum',
  labLocation: (data: Record<string, any>): number =>
    enumValueToIndex(HubLocationValues, data.labLocation.toLowerCase()),
  userComment: 'problemTypeComment',
  callBackTime: null,
  collectionDateTime: 'collectionDate',
  problemStartDateTime: 'problemStartDate',
  createdBy: 'enteredBy',
  checkedOutBy: null,
  hubLastUpdateTime: 'lastUpdatedDate',
  placLastUpdateTime: 'lastUpdatedDate',
};
