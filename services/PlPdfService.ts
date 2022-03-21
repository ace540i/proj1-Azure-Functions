import { Context } from '@azure/functions';
import { uniq } from 'lodash';
import { ICreatePlPdf, ProblemReportEnum } from '../types';
import ServiceBusBuffer from '../utils/service-bus/ServiceBusBuffer';
import * as apiClient from './api-client';

export class PlPdfService {
  async retryLater(context: Context, queue: string, pdf: ICreatePlPdf): Promise<void> {
    const serviceBusBuffer = new ServiceBusBuffer(context);

    for (const id of pdf.ids) {
      serviceBusBuffer.sendToServiceBusQueue(queue, {
        id,
      });
    }
    await serviceBusBuffer.execute();

    context.log.warn(`Retry => Queue: ${queue} | PDF:`, pdf);
  }

  async generatePdf(context: Context, ids: number[], queue: string, type: ProblemReportEnum): Promise<void> {
    const pdf: ICreatePlPdf = { ids: uniq(ids), type };

    if (!pdf.ids.length) {
      context.log.warn(`No PL (${type}) PDF to create`);
      return;
    }

    try {
      context.log.info(`Create PL (${type}) PDF:`, pdf);

      const status = await apiClient.generatePlPdf(pdf);

      if (status) {
        context.log.info(`PL (${type}) PDF was successfully created`);
      } else {
        context.log.warn(`No PL (${type}) PDF to create`);
      }
      //to success
    } catch (e) {
      context.log.error('[ERROR] Unable to generate PDF: ', e.message);

      // add to error list
      await this.retryLater(context, queue, pdf); // to comment or remove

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
