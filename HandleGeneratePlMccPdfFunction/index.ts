import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages } from '../utils/serviceBus';

const generatePlMccPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MCC PDF');
  const queue = process.env.PL_REPORT_MCC_QUEUE;
  const queueMessages = await getQueueMessages<{ id: number }>(queue);
  const ids = queueMessages.map((message) => message.id);

  await PlPdfService.generatePdf(context, ids, queue, ProblemReportEnum.MCC);
};

export default generatePlMccPdf;
