import { AzureFunction, Context } from '@azure/functions';
import { ICreatePdf } from '../types';
import * as apiClient from '../services/api-client';

const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context, message: any): Promise<void> {
  context.log('ServiceBus topic trigger function for generate summary PDF for alert:', message.id);

  const pdf: ICreatePdf = {
    alertId: message.id,
    template: 'summary',
    container: process.env.AZURE_STORAGE_CONTAINER_SUMMARY,
  };

  try {
    await apiClient.generatePdf(pdf);
    // @TODO: Send to Print topic
  } catch (e) {
    context.log('[ERROR] Unable to generate PDF.', e.message);
  }
};

export default HandleGenerateSummaryPdfFunction;
