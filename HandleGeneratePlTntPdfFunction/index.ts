import { AzureFunction, Context } from '@azure/functions';
import { ICreateSummaryPlPdf } from '../types';
import { getQueueMessages } from '../utils/serviceBus';
import * as apiClient from '../services/api-client';

const generatePlTntPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL TNT PDF');

  const pdf: ICreateSummaryPlPdf = {
    ids: [],
  };

  try {
    const queueMessages = await getQueueMessages(process.env.PL_REPORT_TNT_QUEUE);

    for (const message of queueMessages) {
      pdf.ids.push(message.id);
    }

    if (pdf.ids.length > 0) {
      pdf.ids = pdf.ids.filter((item, index) => pdf.ids.indexOf(item) === index);

      context.log.info('Create PL TNT PDF:', pdf);

      await apiClient.generatePlTntPdf(pdf);

      context.log.info('PL TNT PDF was success created');
    } else {
      context.log.warn('No PL TNT PDF to create');
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGeneratePlTntPdfFunction',
        errorText: 'An exception occurred while calling the API to create a pdf (generatePlTntPdf())',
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

export default generatePlTntPdf;
