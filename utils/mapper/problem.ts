import moment from 'moment-timezone';
import { enumValueToIndex } from '../enumArray';
import { PatientModalityValues, PatientTypeValues, ProblemTypesValues, HubLocationValues } from '../../types';

export const mappingProblem = {
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNumber',
  patientId: 'patientId',
  patientName: 'patientName',
  patientModality: (data: Record<string, any>): number => enumValueToIndex(PatientModalityValues, data.modalityCode),
  patientType: (data: Record<string, any>): number => enumValueToIndex(PatientTypeValues, data.patientType),
  problemType: (data: Record<string, any>): number => enumValueToIndex(ProblemTypesValues, data.problemTypeCode),
  patientDateOfBirth: 'patientDob',
  problemTypeName: 'problemTypeName',
  orderTestCode: 'orderTestCode',
  orderTestName: 'orderTestName',
  testComment: 'testComment',
  hlabFacilityNumber: 'hlabFacilityNum',
  labLocation: (data: Record<string, any>): number =>
    enumValueToIndex(HubLocationValues, data.labLocation.toLowerCase()),
  userComment: 'problemTypeComment',
  callBackTime: null,
  collectionDateTime: (data: Record<string, any>): string =>
    data.collectionDate ? moment.utc(data.collectionDate).toISOString() : null,
  problemStartDateTime: (data: Record<string, any>): string => moment.utc(data.problemStartDate).toISOString(),
  createdBy: 'enteredBy',
  checkedOutBy: null,
  hubTimeCreated: (data: Record<string, any>): string => moment.utc(data.createdDate).toISOString(),
  hubLastUpdateTime: (data: Record<string, any>): string => moment.utc(data.lastUpdatedDate).toISOString(),
  placLastUpdateTime: (data: Record<string, any>): string => moment.utc(data.lastUpdatedDate).toISOString(),
};
