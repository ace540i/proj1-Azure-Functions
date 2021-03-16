import { AzureFunction, Context } from '@azure/functions';
import { ICreateSummaryPlPdf } from '../types';
import { getQueueMessages } from '../utils/serviceBus';
import * as apiClient from '../services/api-client';

const generateSummaryPlPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary PL PDF');

  const pdf: ICreateSummaryPlPdf = {
    ids: [],
  };

  try {
    const queueMessages = await getQueueMessages(process.env.PL_REPORT_SUMMARY_QUEUE);

    for (const message of queueMessages) {
      pdf.ids.push(message.id);
    }

    if (pdf.ids.length > 0) {
      pdf.ids = pdf.ids.filter((item, index) => pdf.ids.indexOf(item) === index);

      context.log.info('Create summary PL PDF:', pdf);

      await apiClient.generateSummaryPlPdf(pdf);

      context.log.info('PL PDF was success created');
    } else {
      context.log.warn('No PL PDF to create');
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGenerateSummaryPlPdfFunction',
        errorText: 'An exception occurred while calling the API to create a pdf (generateSummaryPlPdf())',
        errorData: {
          message: e.message,
          rawException: e,
        },
      });
    } catch {
      context.log.error('[ERROR] Unable to log exception.');
    }

    throw e;
  }
};

export default generateSummaryPlPdf;
