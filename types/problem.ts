export interface ICreateProblemLogDTO {
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  patientName: string;
  patientModality: number;
  patientType: number;
  problemType: number;
  problemTypeName: string;
  orderTestCode: string;
  orderTestName: string;
  testComment: string;
  hLabfacilityNumber: string;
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
  timeCreated: string;
}

export interface IProblemLogDTO extends ICreateProblemLogDTO {
  id: number;
  timeCreated: string;
}
