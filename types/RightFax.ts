export interface RightFax {
  jobType: 'fax' | 'print';
  destination: string;
  reportFileName: string;
  container: 'immediate' | 'summary' | 'cancelled';
  reportGuid: string;
  triggeredBy: string;
}

export interface IRightFaxJob {
  id: number;
  jobIdentifier: string | null;
  fileIdentifier: string | null;
  fileName: string | null;
  jobType: number;
  destination: string | null;
  status: string | null;
  triggeredBy: string | null;
  timeCreated: string;
  source: 'Alert Call' | 'Problem Log' | 'Cancelled';
}

export enum RightFaxStatusEnum {
  CREATED = 'Created',
  NONE = 'None',
  PROCESSING = 'Processing',
  WAITING = 'Waiting',
  WARNING = 'Warning',
  FAILED = 'Failed',
  CANCELLED = 'Cancelled',
  SUCCEEDED = 'Succeeded',
}

export interface IRightFaxLink {
  Rel: string;
  Href: string;
}

export interface IRightFaxItem {
  Id: string;
  RootId: string;
  SendJobId: string;
  UserId: string;
  UserName: string;
  Box: string;
  FolderName: string;
  FolderId: string;
  Direction: string;
  PageCount: number;
  Condition: RightFaxStatusEnum;
  Status: string;
  StatusText: string;
  From: string;
  To: string;
  Destination: string;
  Company: string;
  VoiceNumber: string;
  CreateTime: string;
  IsContentDeleted: boolean;
  HasCoversheet: boolean;
  IsArchived: boolean;
  IsDeleted: boolean;
  IsPrinted: boolean;
  HasOcr: boolean;
  OcrData: string;
  HasPdf: boolean;
  Delivery: string;
  StatusBall: string;
  IsSendJob: boolean;
  CanDelete: boolean;
  CanRetry: boolean;
  CanRetryToAltDestination: boolean;
  CanSendNow: boolean;
  CanCancelSend: boolean;
  CanPrint: boolean;
  CanSave: boolean;
  CanUndelete: boolean;
  CanView: boolean;
  CanViewProperties: boolean;
  CanRoute: boolean;
  CanResend: boolean;
  CanForwardInternally: boolean;
  CanForwardExternally: boolean;
  CanApprove: boolean;
  Viewed: boolean;
  UnViewed: boolean;
  HoldReleased: boolean;
  IsForwarded: boolean;
  IsAnnotated: boolean;
  Priority: string;
  DiagnosticMode: string;
  Tags: Record<string, any>[];
  BillingCode1: string;
  BillingCode2: string;
  ForwardedList: Record<string, any>[];
  Comments: string;
  NumberTxRxRecords: number;
  BinaryFileAttachmentsBytes: number;
  LastHistoryChange: string;
  FineCover: boolean;
  GatewayFax: boolean;
  HasTxRxNotes: boolean;
  RequestingAPdf: boolean;
  DataForNewerVersions: string;
  MessageFromTransport: string;
  DidDnis: string;
  ExternalJobId: string;
  Ani: string;
  CompletionEvent: boolean;
  UniqueId: string;
  Links: IRightFaxLink[];
}

export interface IRightFax {
  TotalCount: number;
  Skipped: number;
  Top: number;
  Items: IRightFaxItem[];
  Links: IRightFaxLink[];
}
