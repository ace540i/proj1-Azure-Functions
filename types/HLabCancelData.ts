export interface HLabCancelData {
  hlabCancelDataPk: number;
  labFk: string;
  requisitionId: string;
  hlabNumber: string;
  fmcNumber: string;
  facilityName: string;
  patientId: string;
  patientName: string;
  accessionNumber: string;
  orderTestCode: string;
  orderTestName: string;
  collectionDateTime: string;
  establishedDateTime: string;
  refpname: string;
  condcode: string;
  condname: string;
  nonreportable: number;
  hasbeenreleased: boolean;
  queueName: string;
  createdDate: string;
  createdBy: string;
  lastUpdatedDate: string;
  lastUpdatedBy: string;
}
