export interface ISpecimenCondition {
  id: number;
  requisitionId: string;
  accessionNumber: string;
  patientId: string;
  orderTestCode: string;
  resultTestCode: string;
  comment: string;
  specimenName: string;
  timeCreated?: string;
  timeUpdated: string;
}
