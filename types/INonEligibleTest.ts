export interface INonEligibleTest {
  sourceAlertKey: string;
  requisitionId: string;
  accessionNo: string;
  receivingFacility1: string;
  patientId: string;
  compoundTestCode: string;
  rrEntityJson: string;
  rejectionReason: string;
  timeCreated?: string;
  lastUpdatedTime?: string;
}
