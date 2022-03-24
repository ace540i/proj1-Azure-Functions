import { AzureFunction, Context } from '@azure/functions';
import { uniq } from 'lodash';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';

const QUEUE = process.env.PL_REPORT_ECMPD_QUEUE;
const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE);

const generatePlEcmpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL ECMPD PDF');

  const queue = process.env.PL_REPORT_ECMPD_QUEUE;
  const queueMessages = await messageLifecycleHandler.getMessages();
  const ids = queueMessages.map((message) => message.body.id);
  const uniqIds = uniq(ids);

  try {
    for (const uniqId of uniqIds) {
      try {
        await PlPdfService.generatePdf(context, [uniqId], queue, ProblemReportEnum.ECMPD);

        messageLifecycleHandler.appendMessages(
          'success',
          queueMessages.filter((message) => message.body.id === uniqId),
        );
      } catch (error) {
        context.log.error('[ERROR] Unable to generate PDF for uniqId: ', uniqId, ' - ', error.message);
        messageLifecycleHandler.appendMessages(
          'error',
          queueMessages.filter((message) => message.body.id === uniqId),
        );
      }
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

export default generatePlEcmpdPdf;
