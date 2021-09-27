import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { getMessageRetryHandler, getQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
const QUEUE = process.env.PL_REPORT_DDOV_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const generatePlDdovPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary DDOV PDF');
  messageRetryHandler.context = context;
  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  const bodies = queueMessages.map((msg) => msg.body);
  const { pdfIds, doneProblems } = await groupProblemIds(context, bodies);
  try {
    if (doneProblems.length > 0) {
      context.log.info('Move problems to done status (will not be included in report)', doneProblems);

      for (const problem of doneProblems) {
        await apiClient.patchProblemStatus({
          problemIds: [problem.id],
          problemStatus: ProblemStatusEnum.DONE,
          problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
          userNotes: problem.newDate,
        });
      }
    }

    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.DDOV);
  } catch (error) {
    await messageRetryHandler.tryRetry(...queueMessages);
  }
};

export default generatePlDdovPdf;
