import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages } from '../utils/service-bus/serviceBus';

const generatePlEcmpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL ECMPD PDF');
  const queue = process.env.PL_REPORT_ECMPD_QUEUE;
  const queueMessages = (await getQueueMessages<{ id: number }>(queue)).map((message) => message.body);
  const ids = queueMessages.map((message) => message.id);

  await PlPdfService.generatePdf(context, ids, queue, ProblemReportEnum.ECMPD);
};

export default generatePlEcmpdPdf;
