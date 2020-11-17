export interface INonEligibleProblem {
  id?: string;
  requisitionId: string;
  accessionNumber: string;
  problemTypeCode: string;
  patientId: string;
  orderTestCode: string;
  hubEntityJson: string;
  rejectionReason: string;
}
