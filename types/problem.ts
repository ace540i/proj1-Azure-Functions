export interface ICreateProblemLogDTO {
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  patientName: string;
  patientModality: number;
  patientType: number;
  patientDateOfBirth: string;
  problemType: number;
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
  problemStatus: number;
  workflowType: number;
  department: number;
  callBackTime: string;
  collectionDateTime: string;
  problemStartDateTime: string;
  createdBy: string;
  checkedOutBy: string;
  hubLastUpdateTime: string;
  placLastUpdateTime: string;
}

export interface IProblemLogDTO extends ICreateProblemLogDTO {
  id: number;
  timeCreated: string;
}
