import { Context } from '@azure/functions';
import { ICreatePlPdf } from '../types';
import { getQueueMessages } from '../utils/serviceBus';
import * as apiClient from './api-client';

export class PlPdfService {
  async generatePdf(context: Context, queue: string, type: string): Promise<void> {
    const pdf: ICreatePlPdf = {
      ids: [],
      template: type,
    };

    try {
      const queueMessages = await getQueueMessages(queue);

      for (const message of queueMessages) {
        pdf.ids.push(message.id);
      }

      if (pdf.ids.length > 0) {
        pdf.ids = pdf.ids.filter((item, index) => pdf.ids.indexOf(item) === index);

        context.log.info(`Create PL (${type}) PDF:`, pdf);

        await apiClient.generatePlPdf(pdf);

        context.log.info(`PL (${type}) PDF was success created`);
      } else {
        context.log.warn(`No PL (${type}) PDF to create`);
      }
    } catch (e) {
      context.log.error('[ERROR] Unable to generate PDF.', e.message);

      try {
        await apiClient.logException({
          process: 'Service generatePdf',
          errorText: 'An exception occurred while calling the API to create a pdf',
          errorData: {
            message: e.message,
            rawException: e,
            queue,
            type,
          },
        });
      } catch {
        context.log.error('[ERROR] Unable to log exception.');
      }

      throw e;
    }
  }
}

export default new PlPdfService();
