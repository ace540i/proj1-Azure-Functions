import { enumValueToIndex } from '../enumArray';
import { PatientModalityValues, PatientTypeValues } from '../../types';
import { ProblemTypesValues } from '../../types/ProblemTypesEnum';
import { HubLocationValues } from '../../types/HubLocationEnum';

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
  hLabfacilityNumber: 'hlabFacilityNum',
  labLocation: (data: Record<string, any>): number => enumValueToIndex(HubLocationValues, data.labLocation),
  userComment: 'problemTypeComment',
  callBackTime: null,
  collectionDateTime: 'collectionDate',
  problemStartDateTime: 'problemStartDate',
  createdBy: 'enteredBy',
  checkedOutBy: null,
  hubLastUpdateTime: 'lastUpdatedDate',
  placLastUpdateTime: 'lastUpdatedDate',
};
