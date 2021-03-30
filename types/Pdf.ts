export interface ICreateImmediatePdf {
  alertId: number;
}

export interface ICreateSummaryPdf {
  hlabNum: string;
  alerts: number[];
}

export interface ICreateSummaryPlPdf {
  ids: number[];
}
