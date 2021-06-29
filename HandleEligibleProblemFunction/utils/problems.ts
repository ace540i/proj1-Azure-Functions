import * as apiClient from '../../services/api-client';
import { ICreateProblemLogDTO, IProblemLogDTO } from '../../types';

export const createOrUpdateProblem = async (problem: ICreateProblemLogDTO): Promise<IProblemLogDTO> => {
  const existingProblem: IProblemLogDTO = await apiClient.getExistingProblem(problem);

  return existingProblem
    ? await apiClient.updateProblem(existingProblem.id, {
        ...problem,
        problemStatus: existingProblem.problemStatus,
        workflowType: existingProblem.workflowType,
        department: existingProblem.department,
      })
    : await apiClient.createProblem(problem);
};
