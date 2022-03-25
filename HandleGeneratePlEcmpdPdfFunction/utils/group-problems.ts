import { Context } from '@azure/functions';
import { uniq } from 'lodash';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';

export const groupProblemIds = async (
  context: Context,
  queueMessages: number[],
): Promise<{
  facilitiesAndIdsMaps: Map<string, number[]>;
  errorIds: number[];
}> => {
  const messagesIds: number[] = uniq(queueMessages);
  const facilitiesAndIdsMaps: Map<string, number[]> = new Map<string, number[]>();
  const errorIds: number[] = [];

  for (const messageId of messagesIds) {
    try {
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
    } catch (error) {
      errorIds.push(messageId);
      context.log.error('[ERROR] Unable to fetch problem for message Id: ', messageId, ' - ', error.message);
    }
  }

  return { facilitiesAndIdsMaps, errorIds };
};
