export interface IProblemTypeLookupInfo {
  workflowType: number;
  initialDepartment: number;
  initialStatus: number;
}

export interface IProblemTypeLookup extends IProblemTypeLookupInfo {
  id: number;
  problemType: number;
  problemTypeName: string;
}
