import { AzureFunction, Context } from '@azure/functions';
import { ICreateSummaryPdf } from '../types';
import * as apiClient from '../services/api-client';

const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context, message: any): Promise<void> {
  context.log('ServiceBus topic trigger function for generate summary PDF for alerts:', message);

  const pdf: ICreateSummaryPdf = {
    alerts: message,
  };

  try {
    await apiClient.generateSummaryPdf(pdf);
    // @TODO: Send to Print topic
  } catch (e) {
    context.log('[ERROR] Unable to generate PDF.', e.message);
  }
};

export default HandleGenerateSummaryPdfFunction;
