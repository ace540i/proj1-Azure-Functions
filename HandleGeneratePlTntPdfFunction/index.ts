import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { completeMessages, getQueueMessages, getMessageRetryHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
const QUEUE = process.env.PL_REPORT_TNT_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const generatePlTntPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL TNT PDF');
  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  const messages = queueMessages.map((message) => message.body);
  try {
    const { pdfIds, doneIds } = await groupProblemIds(context, messages);

    if (doneIds.length > 0) {
      context.log.info('Move problems to done status (will not be included in report)', doneIds);
      await apiClient.patchProblemStatus({
        problemIds: doneIds,
        problemStatus: ProblemStatusEnum.DONE,
        problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
        userNotes: 'TNT Add-On Received in Hlab',
      });
    }

    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.TNT);
    await completeMessages(QUEUE, ...queueMessages);
  } catch (error) {
    messageRetryHandler.tryRetry(...queueMessages);
  }
};

export default generatePlTntPdf;
