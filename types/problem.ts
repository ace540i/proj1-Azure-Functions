import { ProblemStatusEnum } from './ProblemStatusEnum';
import { ProblemTypesEnum } from './ProblemTypesEnum';

export interface ICreateProblemLogDTO {
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  patientName: string;
  patientModality: number;
  patientType: number;
  patientDateOfBirth: string;
  problemType: ProblemTypesEnum;
  problemTypeName: string;
  orderTestCode: string;
  orderTestName: string;
  testComment: string;
  hlabFacilityNumber: string;
  hlabFacilityAccountNumber: string;
  fmcNumber: string;
  labLocation: number;
  orderSystem: string;
  userComment: string;
  problemStatus: ProblemStatusEnum;
  workflowType: number;
  department: number;
  callBackTime: string;
  collectionDateTime: string;
  problemStartDateTime: string;
  createdBy: string;
  checkedOutBy: string;
  hubLastUpdateTime: string;
  placLastUpdateTime: string;
  problemTypeDataJson?: string;
}

export interface IProblemLogDTO extends ICreateProblemLogDTO {
  id: number;
  timeCreated: string;
}
