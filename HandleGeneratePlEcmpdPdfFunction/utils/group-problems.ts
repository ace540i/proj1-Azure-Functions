import { uniq } from 'lodash';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';

export const groupProblemIds = async (queueMessages: number[]): Promise<Map<string, number[]>> => {
  const messagesIds: number[] = uniq(queueMessages);
  const facilitiesAndIdsMaps: Map<string, number[]> = new Map<string, number[]>();

  for (const messageId of messagesIds) {
    const problem: IProblemLogDTO | null = await apiClient.getProblemById(messageId);

    if (
      !problem ||
      problem.problemStatus === ProblemStatusEnum.CALL ||
      problem.problemStatus === ProblemStatusEnum.UPDATE ||
      problem.problemStatus === ProblemStatusEnum.DONE
    ) {
      continue;
    }

    const hlabNum = problem.hlabFacilityNumber;

    if (!facilitiesAndIdsMaps.has(hlabNum)) {
      facilitiesAndIdsMaps.set(hlabNum, []);
    }

    facilitiesAndIdsMaps.get(hlabNum).push(messageId);
  }

  return facilitiesAndIdsMaps;
};
