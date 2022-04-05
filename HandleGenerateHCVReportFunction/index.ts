import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { generateHCVReport } from '../utils/alerts';
import { logQueueMessages } from '../utils/logger';
const QUEUE = process.env.REPORT_HCV_QUEUE || 'report-hcv-queue';
// const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE);

const HandleGenerateHCVReportFunction: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info('ServiceBus queue trigger function for generate HCV report');

  const queueMessages = await messageLifecycleHandler.getMessages();
  logQueueMessages(context, queueMessages, 'HCV');

  try {
    // messsages are HCV alerts
    const messages = queueMessages.map((message) => message.body);

    if (!queueMessages.length) {
      context.log.info('No queue messages for HCV report creation');
      return;
    }

    const { errorIds, successIds } = await generateHCVReport(context, messages);

    messageLifecycleHandler.appendMessages(
      'success',
      queueMessages.filter((message) => successIds.includes(message.body.id)),
    );

    messageLifecycleHandler.appendMessages(
      'error',
      queueMessages.filter((message) => errorIds.includes(message.body.id)),
    );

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
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGenerateHCVReportFunction',
        errorText: 'An exception occurred while generating HCV Report',
        errorData: {
          message: e.message,
          rawException: e,
        },
      });
    } catch {
      context.log.error('[ERROR] Unable to log exception.');
    }

    context.log.info(
      'QueueMessages - Total: ',
      messageLifecycleHandler.getMessagesByType('total').length,
      ', Success: ',
      messageLifecycleHandler.getMessagesByType('success').length,
      ', Error: ',
      messageLifecycleHandler.getMessagesByType('error').length,
    );

    await messageLifecycleHandler.tryRetry(true);

    throw e;
  }
};

export default HandleGenerateHCVReportFunction;
