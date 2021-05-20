import { IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiClient from '../../services/api-client';

// Rule stated in https://dev.azure.com/SpectraLabs/PLAC/_wiki/wikis/PLAC.wiki/111/Auto-Resolve-Workflow
export const groupProblemIds = async (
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

    const problems = await apiClient.queryActiveProblems({ accessionNumber: problem.accessionNumber });

    if (problems.length === 1) {
      pdfIds.push(problem.id);
      continue;
    }

    const shouldBeMoveToUpdateStatus = problems.some(
      (p) => p.id !== problem.id && p.orderTestCode?.toLowerCase() !== 'tnt' && p.orderTestCode?.toLowerCase() !== 'cs',
    );

    if (shouldBeMoveToUpdateStatus) {
      updateIds.push(problem.id);
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds, updateIds };
};
