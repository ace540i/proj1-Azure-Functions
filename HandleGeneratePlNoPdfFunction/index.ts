import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { logQueueMessages } from '../utils/logger';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const QUEUE = process.env.PL_REPORT_NO_QUEUE;

const generatePlNoPdf: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info('ServiceBus queue trigger function for generate PL NO Problem PDF');
  const queueMessages = await messageLifecycleHandler.getMessages();

  logQueueMessages(context, queueMessages, 'NO');

  const messages = queueMessages.map((message) => message.body);
  const { pdfIds, updateIds } = await groupProblemIds(context, messages);

  try {
    if (updateIds.length > 0) {
      context.log.info('Move problems to update status (will not be included in report)', updateIds);

      await apiClient.patchProblemStatus({
        problemIds: updateIds,
        problemStatus: ProblemStatusEnum.UPDATE,
        problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
        userNotes: 'NO Entered in Hlab',
        department: 2, // Lab department
      });
    }

    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.NO);
    await messageLifecycleHandler.completeMessages();
  } catch (error) {
    await messageLifecycleHandler.tryRetry();
    throw error;
  }
};

export default generatePlNoPdf;
