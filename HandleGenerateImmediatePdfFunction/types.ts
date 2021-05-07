export interface GenerateImmediateReportMessage {
  id: number;
  hlabNum: string;
  shouldSendFax: boolean;
}

export interface GroupedImmediateQueueMessages {
  [key: string]: GenerateImmediateReportMessage[];
}
