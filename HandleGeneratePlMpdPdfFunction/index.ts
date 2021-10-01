import { AzureFunction, Context } from '@azure/functions';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { completeMessages, getLatestQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const generatePlMpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MPD PDF');
  const queue = process.env.PL_REPORT_MPD_QUEUE;
  const queueMessages = await getLatestQueueMessages<{ id: number }>(queue);
  const messages = queueMessages.map((message) => message.body);

  const { pdfIds } = await groupProblemIds(messages);

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.MPD);
  await completeMessages(queue, ...queueMessages);
};

export default generatePlMpdPdf;
