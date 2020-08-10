import { ResultTypeEnum } from '.';

export interface ITestResult {
  mci: number;
  testCode: string;
  testName: string;
  resultName: string;
  resultType: ResultTypeEnum;
  resultComments: string;
  units: string;
  referenceRange: string;
  abnormalFlag: string;
  releaseDateTime: string;
  resultStatus: string;
  reportNotes: string;
  specimenReceiveDateTime: string;
  collectionDateTime: string;
  lastUpdateTime: string;
  messageReceivedDateTime: string;
  rowCreationTime: string;
}
