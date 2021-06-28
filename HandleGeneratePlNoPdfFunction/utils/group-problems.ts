import { Context } from '@azure/functions';
import { uniqBy } from 'lodash';
import { IProblemLogDTO, ProblemStatusEnum, IProblemDetailsDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';
import { processNewItemsFromRepository } from '../../services/api-ords';

// Rule stated in https://dev.azure.com/SpectraLabs/PLAC/_wiki/wikis/PLAC.wiki/111/Auto-Resolve-Workflow
export const groupProblemIds = async (
  context: Context,
  queueMessages: { id: number }[],
): Promise<{ pdfIds: number[]; updateIds: number[] }> => {
  const messages: { id: number }[] = uniqBy(queueMessages, 'id');
  const pdfIds: number[] = [];
  const updateIds: number[] = [];

  for (const message of messages) {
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
        accession_number: problem.accessionNumber,
      }),
    });

    if (!problems.length) {
      pdfIds.push(problem.id);
      continue;
    }

    const shouldBeMoveToUpdateStatus = problems.some(
      (p) => p.orderTestCode?.toLowerCase() !== 'tnt' && p.orderTestCode?.toLowerCase() !== 'cs',
    );

    if (shouldBeMoveToUpdateStatus) {
      updateIds.push(problem.id);
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds, updateIds };
};
