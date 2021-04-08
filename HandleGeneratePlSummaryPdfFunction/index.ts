import { AzureFunction, Context } from '@azure/functions';
import { PlType } from '../types';
import PlPdfService from '../services/PlPdfService';

const generateSummaryPlPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary PL PDF');

  await PlPdfService.generatePdf(context, process.env.PL_REPORT_SUMMARY_QUEUE, PlType.PL);
};

export default generateSummaryPlPdf;
