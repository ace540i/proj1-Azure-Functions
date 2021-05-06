export interface ICreateImmediatePdf {
  alertId: number;
  shouldCreateRightFaxJob?: boolean;
}

export interface ICreateSummaryPdf {
  hlabNum: string;
  alerts: number[];
}

export interface ICreatePlPdf {
  ids: number[];
  template: string;
}

export enum PlType {
  PL = 'pl', // includes DDOV
  TNT = 'tnt',
  NCTP = 'nctp',
  NO = 'no',
  MCC = 'mcc',
  ECMPD = 'ecmpd',
}
