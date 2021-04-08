import { AzureFunction, Context } from '@azure/functions';
import { PlType } from '../types';
import PlPdfService from '../services/PlPdfService';

const generatePlNoPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL NO Problem PDF');

  await PlPdfService.generatePdf(context, process.env.PL_REPORT_NO_QUEUE, PlType.NO);
};

export default generatePlNoPdf;
