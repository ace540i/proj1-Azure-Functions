export interface ICreateNonEligibleProblem {
  requisitionId: string;
  accessionNumber: string;
  problemType: string; // same value as in Hub
  patientId: string;
  orderTestCode: string;
  hubEntityJson: string;
  rejectionReason: string;
}

export interface INonEligibleProblem extends ICreateNonEligibleProblem {
  id: number;
  timeCreated: string;
}
