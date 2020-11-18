/**
 * Item from Oracle Problem Repository
 */
export interface IProblemHubDataDTO {
  problemLogDataPk: number;
  requisitionId: string;
  accessionNumber: string;
  hlabFacilityNum: string;
  collectionDate: string;
  hlabPatientId: string;
  patientDob: string;
  patientName: string;
  patientType: string;
  modalityCode: string;
  orderTestCode: string;
  orderTestName: string;
  problemTypeCode: string;
  problemTypeName: string;
  problemStartDate: string;
  enteredBy: string;
  problemTypeComment: string;
  testComment: string;
  historicalComment: string;
  hmptQueueType: string;
  labFk: number;
  labLocation: string; // HubLocationEnum
  zom149: string;
  sourceLabSystem: string;
  sessionId: number;
  createdDate: string;
  createdBy: string;
  lastUpdatedDate: string;
  lastUpdatedBy: string;
}
