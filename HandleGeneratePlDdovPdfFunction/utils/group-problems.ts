import { Context } from '@azure/functions';
import { IProblemLogDTO, ORDSRouteEnum, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';
import { processNewItemsFromRepository } from '../../services/api-ords';
import { IProblemDetailsDataDTO } from '../../types/IProblemDetailsDataDTO';

// Rule stated in https://dev.azure.com/SpectraLabs/PLAC/_wiki/wikis/PLAC.wiki/111/Auto-Resolve-Workflow
export const groupProblemIds = async (
  context: Context,
  queueMessages: { id: number }[],
): Promise<{ pdfIds: number[]; doneIds: number[] }> => {
  const pdfIds: number[] = [];
  const doneIds: number[] = [];

  for (const message of queueMessages) {
    const problem: IProblemLogDTO | null = await apiClient.getProblemById(message.id);

    if (!problem) {
      continue;
    }

    if (problem.problemStatus !== ProblemStatusEnum.RESEARCH) {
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

    const shouldMoveToDoneStatus = problems.some(
      (problemDetail) => problemDetail.collectionDateTime !== problem.collectionDateTime,
    );

    if (shouldMoveToDoneStatus) {
      doneIds.push(problem.id);
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds, doneIds };
};
