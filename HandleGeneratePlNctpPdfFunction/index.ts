import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { completeMessages, getMessageRetryHandler, getQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
const QUEUE = process.env.PL_REPORT_NCTP_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const generatePlNctpPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL NCTP PDF');
  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  const messages = queueMessages.map((message) => message.body);

  const { pdfIds, doneIds } = await groupProblemIds(context, messages);
  try {
    if (doneIds.length > 0) {
      context.log.info('Move problems to done status (will not be included in report)', doneIds);
      await apiClient.patchProblemStatus({
        problemIds: doneIds,
        problemStatus: ProblemStatusEnum.DONE,
        problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
        userNotes: 'NCTP SysResolved as Entered in Hlab',
      });
    }

    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.NCTP);
    await completeMessages(QUEUE, ...queueMessages);
  } catch (error) {
    await messageRetryHandler.tryRetry(...queueMessages);
  }
};

export default generatePlNctpPdf;
