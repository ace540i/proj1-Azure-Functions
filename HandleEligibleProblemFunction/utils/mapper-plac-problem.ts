import { ICreateProblemLogDTO, IFacilityDetails, IProblemTypeLookupInfo, IProblemHubDataDTO } from '../../types';
import { mapToObject } from '../../utils/mapper';
import { mappingProblem } from '../../utils/mapper/problem';

type ProblemWithHubDataType = Omit<
  ICreateProblemLogDTO,
  'hlabFacilityAccountNumber' | 'fmcNumber' | 'orderSystem' | 'problemStatus' | 'workflowType' | 'department'
>;

export const createPlacProblemEntity = (
  problemItem: IProblemHubDataDTO,
  facilityItem: IFacilityDetails,
  lookupItem: IProblemTypeLookupInfo,
): ICreateProblemLogDTO => {
  return {
    ...mapToObject<ProblemWithHubDataType>(mappingProblem, problemItem),
    hlabFacilityNumber: facilityItem.hlabNum,
    hlabFacilityAccountNumber: `${facilityItem.facilityNum}${facilityItem.location}`,
    fmcNumber: facilityItem.facilityNum,
    orderSystem: facilityItem.intExtStudy,
    problemStatus: lookupItem.initialStatus,
    workflowType: lookupItem.workflowType,
    department: lookupItem.initialDepartment,
  };
};
