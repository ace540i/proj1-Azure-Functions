/**
 * Item from Oracle Problem Details Repository through ORDS
 */
export interface IProblemDetailsDataDTO {
  labOrderDetailsPk: number;
  requisitionId: string;
  accessionNumber: string;
  collectionDate: string;
  orderTestCode: string;
  orderTestName: string;
  collectionDateTime: string;
  orderDetailStatus: string;
  lastUpdatedDate: string;
}
