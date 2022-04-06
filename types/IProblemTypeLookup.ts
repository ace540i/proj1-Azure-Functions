import { ProblemTypesEnum } from './ProblemTypesEnum';

export interface IProblemTypeLookupInfo {
  workflowType: number;
  initialDepartment: number;
  initialStatus: number;
}

export interface IProblemTypeLookup extends IProblemTypeLookupInfo {
  id: number;
  problemType: ProblemTypesEnum;
  problemTypeName: string;
}
