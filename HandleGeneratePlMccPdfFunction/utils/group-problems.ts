import { Context } from '@azure/functions';
import { IProblemDetailsDataDTO, IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';
import { processNewItemsFromRepository } from '../../services/api-ords';
import { getMCCMissingCodes } from '../../HandleEligibleProblemFunction/utils/problem-type-data';

// Rule in user story 1189
export const groupProblemIds = async (
  context: Context,
  queueMessages: { id: number }[],
): Promise<{ pdfIds: number[]; doneIds: number[] }> => {
  const pdfIds: number[] = [];
  const doneIds: number[] = [];

  for (const message of queueMessages) {
    const problem: IProblemLogDTO | null = await apiClient.getProblemById(message.id);

    if (
      !problem ||
      problem.problemStatus === ProblemStatusEnum.UPDATE ||
      problem.problemStatus === ProblemStatusEnum.DONE
    ) {
      continue;
    }

    const problems: IProblemDetailsDataDTO[] = await processNewItemsFromRepository<IProblemDetailsDataDTO>({
      subRoute: process.env.ORDS_PROBLEM_LOG_ORDER_DETAILS_ENDPOINT,
      context,
      queryParams: JSON.stringify({
        requisition_id: problem.requisitionId,
      }),
    });

    const missingCodes: string[] = getMCCMissingCodes(problem.userComment);

    const shouldMovetoDoneStatus = missingCodes.every((code) => problems.some((p) => p.orderTestCode === code.trim()));

    if (shouldMovetoDoneStatus) {
      doneIds.push(problem.id);
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds, doneIds };
};
