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
  template: string;
}

export enum PdfPlType {
  DDOV = 'ddov',
  TNT = 'tnt',
  NCTP = 'nctp',
  NO = 'no',
  MCC = 'mcc',
  ECMPD = 'ecmpd',
  MPD = 'mpd',
}
