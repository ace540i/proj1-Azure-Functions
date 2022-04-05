import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';
import { logQueueMessages } from '../utils/logger';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { GroupedSummaryQueueMessages } from './types';
const QUEUE = process.env.REPORT_SUMMARY_QUEUE;

const MSG_QUEUE_LIMIT = parseInt(process.env.SUMMARY_MSG_QUEUE_LIMIT) || Infinity;

const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info('ServiceBus queue trigger function for generate summary PDF');
  context.log.info(`Max number of messages to be fetched from the queue: ${MSG_QUEUE_LIMIT}`);

  const queueMessages = await messageLifecycleHandler.getMessages(MSG_QUEUE_LIMIT);
  logQueueMessages(context, queueMessages, 'Summary');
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
    await messageLifecycleHandler.completeMessages();
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);
    await messageLifecycleHandler.tryRetry();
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
