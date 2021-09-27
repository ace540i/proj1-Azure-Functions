import { AzureFunction, Context } from '@azure/functions';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { completeMessages, getMessageRetryHandler, getQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';
const QUEUE = process.env.PL_REPORT_MPD_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const generatePlMpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MPD PDF');
  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  const messages = queueMessages.map((msg) => msg.body);

  const { pdfIds } = await groupProblemIds(messages);
  try {
    await PlPdfService.generatePdf(context, pdfIds, QUEUE, ProblemReportEnum.MPD);
    await completeMessages(QUEUE, ...queueMessages);
  } catch (error) {
    messageRetryHandler.tryRetry(...queueMessages);
  }
};

export default generatePlMpdPdf;
