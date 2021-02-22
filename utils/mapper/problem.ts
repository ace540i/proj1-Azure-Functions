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
    data.collectionDate ? moment.utc(data.collectionDate).format('YYYY-MM-DD HH:mm:ss Z') : null,
  problemStartDateTime: (data: Record<string, any>): string =>
    moment.utc(data.problemStartDate).format('YYYY-MM-DD HH:mm:ss Z'),
  createdBy: 'enteredBy',
  checkedOutBy: null,
  hubLastUpdateTime: (data: Record<string, any>): string =>
    moment.utc(data.lastUpdatedDate).format('YYYY-MM-DD HH:mm:ss Z'),
  placLastUpdateTime: (data: Record<string, any>): string =>
    moment.utc(data.lastUpdatedDate).format('YYYY-MM-DD HH:mm:ss Z'),
};
