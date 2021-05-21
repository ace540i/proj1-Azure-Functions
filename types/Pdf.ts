export interface ICreateImmediatePdf {
  hlabNum: string;
  alerts: number[];
}

export interface ICreateSummaryPdf {
  hlabNum: string;
  alerts: number[];
}

export interface ICreatePlPdf {
  ids: number[];
  type: ProblemReportEnum;
}

export enum ProblemReportEnum {
  DDOV = 0,
  TNT = 1,
  NCTP = 2,
  NO = 3,
  MCC = 4,
  ECMPD = 5,
  MPD = 6,
}
