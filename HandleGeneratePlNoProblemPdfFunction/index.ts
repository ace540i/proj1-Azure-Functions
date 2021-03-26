import { AzureFunction, Context } from '@azure/functions';
import { ICreateSummaryPlPdf } from '../types';
import { getQueueMessages } from '../utils/serviceBus';
import * as apiClient from '../services/api-client';

const generatePlNoProblemPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL NO Problem PDF');

  const pdf: ICreateSummaryPlPdf = {
    ids: [],
  };

  try {
    const queueMessages = await getQueueMessages(process.env.PL_REPORT_NO_PROBLEM_QUEUE);

    for (const message of queueMessages) {
      pdf.ids.push(message.id);
    }

    if (pdf.ids.length > 0) {
      pdf.ids = pdf.ids.filter((item, index) => pdf.ids.indexOf(item) === index);

      context.log.info('Create PL NO Problem PDF:', pdf);

      await apiClient.generatePlNoProblemPdf(pdf);

      context.log.info('PL NO Problem PDF was success created');
    } else {
      context.log.warn('No PL NO Problem PDF to create');
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGeneratePlNoProblemPdfFunction',
        errorText: 'An exception occurred while calling the API to create a pdf (generatePlNoProblemPdf())',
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

export default generatePlNoProblemPdf;
