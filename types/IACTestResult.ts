export interface IACTestResult {
  performingLabId: string;
  resultTestCode: string;
  resultTestName: string;
  resultStatus: number;
  result: string;
  resultType: number;
  resultComments: string;
  units: string;
  referenceRange: string;
  abnormalFlag: number;
  reportNotes: string;
  specimenReceivedDateTime: number;
  collectionDateTime: number;
  releaseDateTime: number;
  lastUpdatedDateTime: string;
  messageReceivedDateTime: string;
  timeCreated: string;
}
