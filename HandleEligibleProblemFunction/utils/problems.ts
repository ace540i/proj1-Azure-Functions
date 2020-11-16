import * as apiClient from '../../services/api-client';
import { ICreateProblemLogDTO, IProblemLogDTO } from '../../types/problem';

export const createOrUpdateProblem = async (problem: ICreateProblemLogDTO): Promise<IProblemLogDTO> => {
  const existingProblem: IProblemLogDTO = await apiClient.getExistingProblem(problem);

  return existingProblem
    ? await apiClient.updateProblem(existingProblem.id, problem)
    : await apiClient.createProblem(problem);
};
