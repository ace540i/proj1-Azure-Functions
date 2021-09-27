import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages, getMessageRetryHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
import * as apiClient from '../services/api-client';
const QUEUE = process.env.PL_REPORT_MCC_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const generatePlMccPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MCC PDF');

  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  const bodies = queueMessages.map((msg) => msg.body);
  const { pdfIds, doneIds } = await groupProblemIds(context, bodies);
  try {
    if (doneIds.length > 0) {
      context.log.info('Move problems to done status (will not be included in report)', doneIds);
      await apiClient.patchProblemStatus({
        problemIds: doneIds,
        problemStatus: ProblemStatusEnum.DONE,
        problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
        userNotes: 'MCC SysResolved as Entered in Hlab',
      });
    }

    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.MCC);
  } catch (error) {
    await messageRetryHandler.tryRetry(...queueMessages);
  }
};

export default generatePlMccPdf;
