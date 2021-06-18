export interface IHubDataImportParamDTO {
  id: number;
  importDataType: string;
  lastUpdatedDate: string | null;
}

export enum HubDataImportParamsEnum {
  AlertCall = 'AlertCall',
  ProblemLog = 'ProblemLog',
  Cancellations = 'Cancellations',
}
