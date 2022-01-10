export interface IIncontactCallLogDTO {
  id: number;
  callStatus: number | null;
  hlabNumber: string | null;
  userEmail: string | null;
  calledPhoneNumber: string | null;
  contactId: number | null;
  timeCreated: string | null;
  progressNotes: string | null;
  lastUpdatedTime: string | null;
}
