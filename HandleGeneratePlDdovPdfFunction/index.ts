import { AzureFunction, Context } from '@azure/functions';
import { uniqBy } from 'lodash';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const QUEUE = process.env.PL_REPORT_DDOV_QUEUE;
const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE);

const generatePlDdovPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary DDOV PDF');

  const queueMessages = await messageLifecycleHandler.getMessages();
  const messages = queueMessages.map((queueMessage) => queueMessage.body);
  const { pdfIds, doneProblems } = await groupProblemIds(context, messages);

  try {
    if (doneProblems.length > 0) {
      context.log.info('Move problems to done status (will not be included in report)', doneProblems);

      for (const problem of doneProblems) {
        try {
          await apiClient.patchProblemStatus({
            problemIds: [problem.id],
            problemStatus: ProblemStatusEnum.DONE,
            problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
            userNotes: problem.newDate,
          });

          messageLifecycleHandler.appendMessages(
            'success',
            queueMessages.filter((message) => message.body.id === problem.id),
          );
        } catch (error) {
          context.log.error(
            '[ERROR] Unable to patchProblemStatus for problem: ',
            JSON.stringify(problem),
            ' - ',
            error.message,
          );

          messageLifecycleHandler.appendMessages(
            'error',
            queueMessages.filter((message) => message.body.id === problem.id),
          );
        }
      }
    }

    try {
      await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.DDOV);

      messageLifecycleHandler.appendMessages(
        'success',
        queueMessages.filter((message) => pdfIds.includes(message.body.id)),
      );
    } catch (error) {
      context.log.error('[ERROR] Unable to generate PDF for pdfIds: ', JSON.stringify(pdfIds), ' - ', error.message);

      messageLifecycleHandler.appendMessages(
        'error',
        queueMessages.filter((message) => pdfIds.includes(message.body.id)),
      );
    }

    context.log.info(
      'QueueMessages - Total: ',
      messageLifecycleHandler.getMessagesByType('total').length,
      ', Success: ',
      messageLifecycleHandler.getMessagesByType('success').length,
      ', Error: ',
      messageLifecycleHandler.getMessagesByType('error').length,
    );

    await messageLifecycleHandler.completeMessages(true);
    await messageLifecycleHandler.tryRetry(true);
  } catch (error) {
    context.log.info(
      'QueueMessages - Total: ',
      messageLifecycleHandler.getMessagesByType('total').length,
      ', Success: ',
      messageLifecycleHandler.getMessagesByType('success').length,
      ', Error: ',
      messageLifecycleHandler.getMessagesByType('error').length,
    );

    await messageLifecycleHandler.tryRetry(true);

    throw error;
  }
};

export default generatePlDdovPdf;
