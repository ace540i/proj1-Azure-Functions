import { AzureFunction, Context } from '@azure/functions';
import { PlType } from '../types';
import PlPdfService from '../services/PlPdfService';

const generatePlTntPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL TNT PDF');

  await PlPdfService.generatePdf(context, process.env.PL_REPORT_TNT_QUEUE, PlType.TNT);
};

export default generatePlTntPdf;
