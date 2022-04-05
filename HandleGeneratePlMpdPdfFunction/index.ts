import { AzureFunction, Context } from '@azure/functions';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { logQueueMessages } from '../utils/logger';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
const QUEUE = process.env.PL_REPORT_MPD_QUEUE;

const generatePlMpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info('ServiceBus queue trigger function for generate PL MPD PDF');
  const queueMessages = await messageLifecycleHandler.getMessages();
  logQueueMessages(context, queueMessages, 'MPD');
  const messages = queueMessages.map((msg) => msg.body);

  const { pdfIds } = await groupProblemIds(messages);
  try {
    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.MPD);
    await messageLifecycleHandler.completeMessages();
  } catch (error) {
    await messageLifecycleHandler.tryRetry();
    throw error;
  }
};

export default generatePlMpdPdf;
