import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import { ICreateSummaryPdf } from '../types';
import * as apiClient from '../services/api-client';
import { getQueueMessages } from '../utils/service-bus/serviceBus';
import { GroupedSummaryQueueMessages, SummaryQueueMessage } from './types';

const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary PDF');

  try {
    const queueMessages: SummaryQueueMessage[] = await getQueueMessages<SummaryQueueMessage>(
      process.env.REPORT_SUMMARY_QUEUE,
    );

    if (!queueMessages.length) {
      context.log.info('No queue messages for summary PDF creation');
    }

    const messagesByFacility: GroupedSummaryQueueMessages = groupBy(queueMessages, 'hlabNum');

    for (const hlabNum in messagesByFacility) {
      const pdf: ICreateSummaryPdf = {
        hlabNum,
        alerts: [],
      };

      for (const message of messagesByFacility[hlabNum]) {
        if (!pdf.alerts.includes(message.id)) {
          pdf.alerts.push(message.id);
        }
      }

      if (pdf.alerts.length > 0) {
        context.log.info('Create summary PDF:', hlabNum, pdf);
        await apiClient.generateSummaryPdf(pdf);
      } else {
        context.log.info('No PDF to create');
      }
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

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
      context.log.error('[ERROR] Unable to log exception.');
    }

    throw e;
  }
};

export default HandleGenerateSummaryPdfFunction;
