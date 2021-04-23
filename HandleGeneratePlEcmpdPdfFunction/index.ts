import { AzureFunction, Context } from '@azure/functions';
import { PlType } from '../types';
import PlPdfService from '../services/PlPdfService';

const generatePlEcmpdPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL ECMPD PDF');

  await PlPdfService.generatePdf(context, process.env.PL_REPORT_ECMPD_QUEUE, PlType.ECMPD);
};

export default generatePlEcmpdPdf;
