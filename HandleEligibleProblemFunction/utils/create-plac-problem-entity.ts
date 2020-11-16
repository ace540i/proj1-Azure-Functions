import { ICreateProblemLogDTO } from '../../types/problem';
import { IProblemHubDataDTO } from '../../types/ProblemDataDTO';
import { IFacilityDetails } from '../../types/IFacilityDetails';
import { IProblemTypeLookupInfo } from '../../types/IProblemTypeLookup';
import { mapToObject } from '../../utils/mapper';
import { mappingProblem } from '../../utils/mapper/problem';

type ProblemWithHubDataType = Omit<ICreateProblemLogDTO, 'hlabFacilityAccountNumber' | 'fmcNumber' | 'orderSystem'>;

export const createPlacProblemEntity = (
  problemItem: IProblemHubDataDTO,
  facilityItem: IFacilityDetails,
  lookupItem: IProblemTypeLookupInfo,
): ICreateProblemLogDTO => {
  return {
    ...mapToObject<ProblemWithHubDataType>(mappingProblem, problemItem),
    hlabFacilityAccountNumber: `${facilityItem.facilityNum}${facilityItem.location}`,
    fmcNumber: facilityItem.facilityNum,
    orderSystem: facilityItem.intExtStudy,
    problemStatus: lookupItem.initialStatus,
    workflowType: lookupItem.workflowType,
    department: lookupItem.initialDepartment,
  };
};
