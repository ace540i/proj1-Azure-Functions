import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages } from '../utils/serviceBus';
import * as apiClient from '../services/api-client';
import { groupProblemIds } from './utils/group-problems';

const generatePlDdovPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary DDOV PDF');
  const queue = process.env.PL_REPORT_DDOV_QUEUE;
  const queueMessages = await getQueueMessages<{ id: number }>(queue);

  const { pdfIds, doneProblems } = await groupProblemIds(context, queueMessages);

  if (doneProblems.length > 0) {
    context.log.info('Move problems to done status (will not be included in report)', doneProblems);
    for (const problem of doneProblems) {
      await apiClient.patchProblemStatus({
        problemIds: [problem.id],
        problemStatus: ProblemStatusEnum.DONE,
        problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
        userNotes: `DDOV DOS Changed oldDOS=${problem.oldCollectionDateTime}, newDOS=${problem.newCollectionDateTime}`,
      });
    }
  }

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.DDOV);
};

export default generatePlDdovPdf;
