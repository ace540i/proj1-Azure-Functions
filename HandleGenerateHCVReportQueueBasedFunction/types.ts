export interface SummaryQueueMessage {
  id: number;
  hlabNum: string;
}

export interface GroupedSummaryQueueMessages {
  [key: string]: SummaryQueueMessage[];
}
