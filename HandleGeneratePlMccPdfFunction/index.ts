import { AzureFunction, Context } from '@azure/functions';
import { PlType } from '../types';
import PlPdfService from '../services/PlPdfService';

const generatePlMccPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL MCC PDF');

  await PlPdfService.generatePdf(context, process.env.PL_REPORT_MCC_QUEUE, PlType.MCC);
};

export default generatePlMccPdf;
