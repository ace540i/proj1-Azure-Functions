import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages } from '../utils/service-bus/serviceBus';
import { groupProblemIds } from './utils/group-problems';

const generatePlMpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MPD PDF');
  const queue = process.env.PL_REPORT_MPD_QUEUE;
  const queueMessages = (await getQueueMessages<{ id: number }>(queue)).map((message) => message.body);

  const { pdfIds } = await groupProblemIds(queueMessages);

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.MPD);
};

export default generatePlMpdPdf;
