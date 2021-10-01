import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { completeMessages, getLatestQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const generatePlMccPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MCC PDF');
  const queue = process.env.PL_REPORT_MCC_QUEUE;
  const queueMessages = await getLatestQueueMessages<{ id: number }>(queue);
  const messages = queueMessages.map((queueMessage) => queueMessage.body);
  const { pdfIds, doneIds } = await groupProblemIds(context, messages);

  if (doneIds.length > 0) {
    context.log.info('Move problems to done status (will not be included in report)', doneIds);
    await apiClient.patchProblemStatus({
      problemIds: doneIds,
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'MCC SysResolved as Entered in Hlab',
    });
  }

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.MCC);
  await completeMessages(queue, ...queueMessages);
};

export default generatePlMccPdf;
