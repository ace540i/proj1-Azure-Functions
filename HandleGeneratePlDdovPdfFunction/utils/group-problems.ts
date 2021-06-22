import { Context } from '@azure/functions';
import moment from 'moment';
import { IProblemLogDTO, ProblemStatusEnum, IProblemDetailsDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';
import { processNewItemsFromRepository } from '../../services/api-ords';

// Rule stated in https://dev.azure.com/SpectraLabs/PLAC/_wiki/wikis/PLAC.wiki/111/Auto-Resolve-Workflow
export const groupProblemIds = async (
  context: Context,
  queueMessages: { id: number }[],
): Promise<{
  pdfIds: number[];
  doneProblems: { id: number; oldCollectionDateTime: string; newCollectionDateTime: string }[];
}> => {
  const pdfIds: number[] = [];
  const doneProblems: { id: number; oldCollectionDateTime: string; newCollectionDateTime: string }[] = [];

  for (const message of queueMessages) {
    const problem: IProblemLogDTO | null = await apiClient.getProblemById(message.id);

    if (!problem) {
      continue;
    }

    if (problem.problemStatus !== ProblemStatusEnum.RESEARCH) {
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

    const existingProblemCollectionDateTime = moment.utc(problem.collectionDateTime).seconds(0).milliseconds(0);

    const foundOrdsProblem = problems.find((problemDetail) => {
      const problemDetailsCollectionDateTime = moment.utc(problemDetail.collectionDateTime).seconds(0).milliseconds(0);
      return !problemDetailsCollectionDateTime.isSame(existingProblemCollectionDateTime);
    });

    if (foundOrdsProblem) {
      doneProblems.push({
        id: problem.id,
        oldCollectionDateTime: problem.collectionDateTime,
        newCollectionDateTime: foundOrdsProblem.collectionDateTime,
      });
      continue;
    }

    pdfIds.push(problem.id);
  }

  return { pdfIds, doneProblems };
};
