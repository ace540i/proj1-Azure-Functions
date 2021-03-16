/**
 * Item from Oracle Result Repository
 */
export interface ResultDataDTO {
  rn: number;
  setid: number;
  requisitionId: string;
  patientId: string;
  accessionNo: string;
  compoundTestCode: string;
  testCode: string;
  testName: string;
  resultName: string;
  textualNumericResult: string;
  units: string;
  referenceRange: string;
  abnormalFlag: string;
  releaseDateTime: number;
  resultsNo: string;
  valueType: string;
  resultStatus: string;
  performingLabId: string;
  sourceOfComment: string;
  hlabFacilityNum: string;
  receivingFacility1: string;
  receivingFacility2: string;
  messageDateTime: string;
  creationTime: string;
  requisitionSsn: string;
  mrn: string;
  patientName: string;
  requisitionDob: string;
  patientModality: string;
  requisitionGender: string;
  repop: string;
  labPk: number;
  requisitionStatus: string;
  obx9: string;
  mci: number;
  accessionStatus: string;
  sessionId: number;
  bodyId: number;
  resultComments: string;
  collectionDateTime: number;
  lastUpdateTime: string;
  reportNotes: string | null;
  patientType: string;
  npi: string;
  orderingPhysicianName: string;
  etl: string | null;
  specimenReceiveDateTime: number;
  orderMethod: string;
  specimenSource: string;
  eastWestFlag: 'SW' | 'SE' | 'SS';
  orderControlReason: string;
}

export type GroupedResultData = Array<ResultDataDTO[]>;
