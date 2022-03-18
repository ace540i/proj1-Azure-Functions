import { AzureFunction, Context } from '@azure/functions';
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

  try {
    await PlPdfService.generatePdf(context, ids, queue, ProblemReportEnum.ECMPD);
    await messageLifecycleHandler.completeMessages();
  } catch (error) {
    await messageLifecycleHandler.tryRetry();
    throw error;
  }
};

export default generatePlEcmpdPdf;
