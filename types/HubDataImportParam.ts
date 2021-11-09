export interface IHubDataImportParamDTO {
  id?: number;
  importDataType: string;
  sourceLastUpdatedDate: string | null;
  offSetLastUpdatedDate: string | null;
  lastOffSet: number | 0;
}

export enum HubDataImportParamsEnum {
  AlertCall = 'AlertCall',
  ProblemLog = 'ProblemLog',
  Cancellations = 'Cancellations',
}
