import { AzureFunction, Context } from '@azure/functions';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { completeMessages, getLatestQueueMessages } from '../utils/service-bus/serviceBus';

const generatePlEcmpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL ECMPD PDF');
  const queue = process.env.PL_REPORT_ECMPD_QUEUE;
  const queueMessages = await getLatestQueueMessages<{ id: number }>(queue);
  const ids = queueMessages.map((queueMessage) => queueMessage.body.id);

  await PlPdfService.generatePdf(context, ids, queue, ProblemReportEnum.ECMPD);
  await completeMessages(queue, ...queueMessages);
};

export default generatePlEcmpdPdf;
