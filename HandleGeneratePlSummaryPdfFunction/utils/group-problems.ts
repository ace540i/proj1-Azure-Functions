import { IProblemLogDTO, ProblemStatusEnum, ProblemTypesEnum } from '../../types';
import * as apiClient from '../../services/api-client';

// Rule stated in https://dev.azure.com/SpectraLabs/PLAC/_wiki/wikis/PLAC.wiki/111/Auto-Resolve-Workflow
export const groupProblemIds = async (
  queueMessages: { id: number }[],
): Promise<{ pdfIds: number[]; doneIds: number[] }> => {
  const pdfIds: number[] = [];
  const doneIds: number[] = [];

  for (const message of queueMessages) {
    const problem: IProblemLogDTO | null = await apiClient.getProblemById(message.id);

    // DDVO validation
    if (problem.problemType !== ProblemTypesEnum.DDOV) {
      pdfIds.push(problem.id);
      continue;
    }

    if (problem.problemStatus === ProblemStatusEnum.RESEARCH) {
      continue;
    }

    const problems = await apiClient.queryProblems({ accessionNumber: problem.accessionNumber });

    if (problems.length === 1) {
      pdfIds.push(problem.id);
      continue;
    }

    const hasSameCollectionDateTime = problems.every((p) => p.collectionDateTime === problem.collectionDateTime);

    if (!hasSameCollectionDateTime) {
      doneIds.push(problem.id);
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds, doneIds };
};
