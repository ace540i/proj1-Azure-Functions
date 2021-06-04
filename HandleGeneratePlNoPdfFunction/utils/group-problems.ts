import { Context } from '@azure/functions';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';
import { IProblemDetailsDataDTO } from '../../types/IProblemDetailsDataDTO';
import { processNewItemsFromRepository } from '../../services/api-ords';
import { ORDSRouteEnum } from '../../types';

// Rule stated in https://dev.azure.com/SpectraLabs/PLAC/_wiki/wikis/PLAC.wiki/111/Auto-Resolve-Workflow
export const groupProblemIds = async (
  context: Context,
  queueMessages: { id: number }[],
): Promise<{ pdfIds: number[]; updateIds: number[] }> => {
  const pdfIds: number[] = [];
  const updateIds: number[] = [];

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
      subRoute: ORDSRouteEnum.PROBLEM_LOG_ORDER_DETAILS,
      context,
      queryParams: JSON.stringify({
        requisition_id: problem.requisitionId,
        accession_number: problem.accessionNumber,
      }),
    });

    if (problems.length === 1) {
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
