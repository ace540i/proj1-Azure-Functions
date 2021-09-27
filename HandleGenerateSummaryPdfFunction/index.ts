import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';
import { completeMessages, getQueueMessages, getMessageRetryHandler } from '../utils/service-bus/serviceBus';
import { GroupedSummaryQueueMessages } from './types';
const QUEUE = process.env.REPORT_SUMMARY_QUEUE;
const messageRetryHandler = getMessageRetryHandler(QUEUE);
const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary PDF');

  const queueMessages = await getQueueMessages<{ id: number }>(QUEUE);
  try {
    const messages = queueMessages.map((message) => message.body);
    if (!queueMessages.length) {
      context.log.info('No queue messages for summary PDF creation');
    }

    const messagesByFacility: GroupedSummaryQueueMessages = groupBy(messages, 'hlabNum');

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
    await completeMessages(QUEUE, ...queueMessages);
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);
    messageRetryHandler.tryRetry(...queueMessages);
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
