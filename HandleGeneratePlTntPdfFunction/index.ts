import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { completeMessages, getLatestQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const generatePlTntPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL TNT PDF');
  const queue = process.env.PL_REPORT_TNT_QUEUE;
  const queueMessages = await getLatestQueueMessages<{ id: number }>(queue);
  const messages = queueMessages.map((message) => message.body);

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

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.TNT);
  await completeMessages(queue, ...queueMessages);
};

export default generatePlTntPdf;
