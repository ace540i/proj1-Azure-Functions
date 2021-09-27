import { AzureFunction, Context } from '@azure/functions';
import PlPdfService from '../services/PlPdfService';
import { ProblemReportEnum } from '../types';
import { completeMessages, getMessageRetryHandler, getQueueMessages } from '../utils/service-bus/serviceBus';
const QUEUE = process.env.PL_REPORT_ECMPD_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const generatePlEcmpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL ECMPD PDF');
  const queue = process.env.PL_REPORT_ECMPD_QUEUE;
  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  const ids = queueMessages.map((message) => message.body.id);
  try {
    await PlPdfService.generatePdf(context, ids, queue, ProblemReportEnum.ECMPD);
    await completeMessages(QUEUE, ...queueMessages);
  } catch (error) {
    messageRetryHandler.tryRetry(...queueMessages);
  }
};

export default generatePlEcmpdPdf;
