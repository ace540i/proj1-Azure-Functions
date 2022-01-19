import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { GroupedSummaryQueueMessages } from './types';
const QUEUE = process.env.REPORT_SUMMARY_QUEUE;
const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE);

const MAX_QUEUE_PREFIX = process.env.GENERATE_SUMMARY_MSG_QUEUE_BASE_NAME;

const HandleGenerateSummaryPdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary PDF');

  const executionHour: number = new Date().getUTCHours();
  const maxMessage: number = parseInt(process.env[MAX_QUEUE_PREFIX + executionHour]) || Infinity;

  context.log.info(`Max number of messages to be fetched from the queue: ${maxMessage}`);

  const queueMessages = await messageLifecycleHandler.getMessages(maxMessage);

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
