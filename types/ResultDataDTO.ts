/**
 * Item from Oracle Result Repository through ORDS
 */
export interface ResultDataDTO {
  alertCallDataPk: number;
  requisitionId: string;
  accessionNumber: string;
  accountNumber: string;
  hlabNumber: string;
  patientType: string;
  modalityCode: string;
  patientId: string;
  patientHomePhone: string;
  ssn: string;
  externalMrn: string;
  patientName: string;
  patientDob: string;
  gender: string;
  messageDateTime: string;
  collectionDateTime: string;
  specimenReceivedDateTime: string;
  releaseDateTime: string;
  orderTestCode: string;
  resultTestCode: string;
  orderTestName: string;
  resultTestName: string;
  resultStatus: string;
  resultComment: string;
  abnormalFlag: string;
  accessionLevelStatus: string;
  referenceRange: string;
  valueType: string;
  unitOfMeasure: string;
  textualResultFull: string;
  performingLab: string;
  sourceLabSystem: string;
  orderingPhysicianNpi: string;
  orderingPhysicianName: string;
  requisitionStatus: string;
  reportNotes: string | null;
  testCategory: string;
  specimenMethodDesc: string;
  eastWestFlag: 'SW' | 'SE' | 'SS';
  resultSequence: string;
  orderControlReason: string;
  orderControlReasonCode: string;
  labFk: number;
  labLocation: string;
  mci: number;
  sessionId: number;
  bodyId: number;
  createdDate: string;
  createdBy: string;
  lastUpdatedDate: string;
  lastUpdatedBy: string;
}

export type GroupedResultData = Array<ResultDataDTO[]>;
