export interface INonEligibleProblem {
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  orderTestCode: string;
  hubEntityJson: string;
  rejectionReason: string;
  id?: number;
  timeCreated?: string;
}
