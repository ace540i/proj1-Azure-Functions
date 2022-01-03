export interface IIncontactCallLogDTO {
  id: number;
  callStatus: number | null;
  hlabNumber: string | null;
  userEmail: string | null;
  calledPhoneNumber: string | null;
  contactId: number | null;
  statusCode: number | null;
  errorMessage: string | null;
  timeCreated: string | null;
  lastUpdatedTime: string | null;
}
