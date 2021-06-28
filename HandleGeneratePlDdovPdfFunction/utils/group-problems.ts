import { Context } from '@azure/functions';
import { uniqBy } from 'lodash';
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
  const messages: { id: number }[] = uniqBy(queueMessages, 'id');
  const pdfIds: number[] = [];
  const doneProblems: { id: number; oldCollectionDateTime: string; newCollectionDateTime: string }[] = [];

  for (const message of messages) {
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

    const existingProblemMoment = getRoundedMomentDate(problem.collectionDateTime);

    const foundOrdsProblem = problems.find((problemDetail) => {
      const problemDetailsMoment = getRoundedMomentDate(problemDetail.collectionDateTime);

      return !problemDetailsMoment?.isSame(existingProblemMoment);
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

const getRoundedMomentDate = (date: string | undefined): moment.Moment | undefined => {
  if (!date) {
    return;
  }

  return moment.utc(date).seconds(0).milliseconds(0);
};
