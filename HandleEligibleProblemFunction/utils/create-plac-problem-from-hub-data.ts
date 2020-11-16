import { ICreateProblemLogDTO } from '../../types/problem';
import { IProblemHubDataDTO } from '../../types/ProblemDataDTO';

export const createPlacProblemFromHubData = (
  problemItem: IProblemHubDataDTO,
): Omit<ICreateProblemLogDTO, 'callBackTime'> => {
  // TODO create ac problem
  return {} as any;
};
