export interface ISpecimenCondition {
  id: number;
  specimenConditionKey: number;
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  orderTestCode: string;
  resultTestCode: string;
  comment: string;
  specimenName: string;
  hubTimeCreated?: string;
  hubTimeUpdated: string;
}
