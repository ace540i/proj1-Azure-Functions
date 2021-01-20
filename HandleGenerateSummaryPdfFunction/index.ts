import { AzureFunction, Context } from '@azure/functions';
import { ICreateSummaryPdf } from '../types';
import * as apiClient from '../services/api-client';
import { getQueueMessages } from '../utils/serviceBus';

const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log('ServiceBus queue trigger function for generate summary PDF');

  const pdf: ICreateSummaryPdf = {
    alerts: [],
  };

  try {
    const queueMessages = await getQueueMessages(process.env.REPORT_SUMMARY_QUEUE);

    for (const message of queueMessages) {
      pdf.alerts.push(message.id);
    }

    if (pdf.alerts.length > 0) {
      pdf.alerts = pdf.alerts.filter((item, index) => pdf.alerts.indexOf(item) === index);

      context.log('Create summary PDF:', pdf);
      await apiClient.generateSummaryPdf(pdf);
    } else {
      context.log('No PDF to create');
    }

    // @TODO: Send to Print topic
  } catch (e) {
    context.log('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGenerateSummaryPdfFunction',
        errorText: 'An exception occurred while calling the API to create a pdf (generateSummaryPdf())',
        errorData: {
          message: e.message,
          rawException: e,
        },
      });
    } catch {
      context.log('[ERROR] Unable to log exception.');
    }

    throw e;
  }
};

export default HandleGenerateSummaryPdfFunction;
