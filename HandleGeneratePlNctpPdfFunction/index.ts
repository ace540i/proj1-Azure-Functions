import { AzureFunction, Context } from '@azure/functions';
import { PlType } from '../types';
import PlPdfService from '../services/PlPdfService';

const generatePlNctpPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL NCTP PDF');

  await PlPdfService.generatePdf(context, process.env.PL_REPORT_NCTP_QUEUE, PlType.NCTP);
};

export default generatePlNctpPdf;
