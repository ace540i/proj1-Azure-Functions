import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { logQueueMessages } from '../utils/logger';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
const QUEUE = process.env.PL_REPORT_TNT_QUEUE;

const generatePlTntPdf: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info('ServiceBus queue trigger function for generate PL TNT PDF');
  const queueMessages = await messageLifecycleHandler.getMessages();
  logQueueMessages(context, queueMessages, 'TNT');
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
    await messageLifecycleHandler.completeMessages();
  } catch (error) {
    await messageLifecycleHandler.tryRetry();
    throw error;
  }
};

export default generatePlTntPdf;
