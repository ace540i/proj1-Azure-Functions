import { AzureFunction, Context } from '@azure/functions';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const QUEUE = process.env.PL_REPORT_ECMPD_QUEUE;

const generatePlEcmpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info('ServiceBus queue trigger function for generate PL ECMPD PDF');

  const queue = process.env.PL_REPORT_ECMPD_QUEUE;
  const queueMessages = await messageLifecycleHandler.getMessages();
  const ids = queueMessages.map((message) => message.body.id);

  try {
    const { facilitiesAndIdsMaps, errorIds } = await groupProblemIds(context, ids);

    for (const [hlabNumber, idsOfFacility] of facilitiesAndIdsMaps) {
      try {
        await PlPdfService.generatePdf(context, idsOfFacility, queue, ProblemReportEnum.ECMPD);

        messageLifecycleHandler.appendMessages(
          'success',
          queueMessages.filter((message) => idsOfFacility.includes(message.body.id)),
        );
      } catch (error) {
        context.log.error('[ERROR] Unable to generate PDF for hlabNumber: ', hlabNumber, ' - ', error.message);
        messageLifecycleHandler.appendMessages(
          'error',
          queueMessages.filter((message) => idsOfFacility.includes(message.body.id)),
        );
      }
    }

    if (errorIds.length) {
      messageLifecycleHandler.appendMessages(
        'error',
        queueMessages.filter((message) => errorIds.includes(message.body.id)),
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

export default generatePlEcmpdPdf;
