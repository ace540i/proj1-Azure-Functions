export interface ICreateNonEligibleProblem {
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  orderTestCode: string;
  hubEntityJson: string;
  rejectionReason: string;
}

export interface INonEligibleProblem extends ICreateNonEligibleProblem {
  id: number;
  timeCreated: string;
}
