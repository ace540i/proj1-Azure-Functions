export interface GenerateImmediateReportMessage {
  id: number;
  hlabNum: string;
}

export interface GroupedImmediateQueueMessages {
  [key: string]: GenerateImmediateReportMessage[];
}
