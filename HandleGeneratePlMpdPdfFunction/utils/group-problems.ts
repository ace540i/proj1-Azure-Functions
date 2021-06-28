import { uniqBy } from 'lodash';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';

// Rule in user story 950
export const groupProblemIds = async (queueMessages: { id: number }[]): Promise<{ pdfIds: number[] }> => {
  const messages: { id: number }[] = uniqBy(queueMessages, 'id');
  const pdfIds: number[] = [];

  for (const message of messages) {
    const problem: IProblemLogDTO | null = await apiClient.getProblemById(message.id);

    if (
      !problem ||
      problem.problemStatus === ProblemStatusEnum.UPDATE ||
      problem.problemStatus === ProblemStatusEnum.DONE
    ) {
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds };
};
