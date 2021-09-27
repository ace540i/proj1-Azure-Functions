import { AzureFunction, Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import { Dictionary, groupBy } from 'lodash';
import * as apiClient from '../services/api-client';
import { ICreateImmediatePdf } from '../types';
import { RightFax } from '../types/RightFax';
import { getMessageRetryHandler, getQueueMessages, MessageRetryHandler } from '../utils/service-bus/serviceBus';
import ServiceBusBuffer from '../utils/service-bus/ServiceBusBuffer';
import { GenerateImmediateReportMessage } from './types';
const QUEUE = process.env.IMMEDIATE_REPORT_QUEUE;
const serviceBusBuffer: ServiceBusBuffer = new ServiceBusBuffer();
const messageRetryHandler: MessageRetryHandler = getMessageRetryHandler(QUEUE);
console.log(messageRetryHandler);
const HandleGenerateImmediatePdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate immediate PDF');
  serviceBusBuffer.context = context;
  messageRetryHandler.context = context;
  const queueMessages: ServiceBusReceivedMessage[] = await getQueueMessages(QUEUE);
  try {
    if (!queueMessages.length) {
      context.log.info('No queue messages for immediate PDF creation');
    }

    const messagesByFacility: Dictionary<ServiceBusReceivedMessage[]> = groupBy(queueMessages, 'body.hlabNum');
    serviceBusBuffer.context = context;
    for (const hlabNum in messagesByFacility) {
      const pdf: ICreateImmediatePdf = {
        hlabNum: hlabNum,
        alerts: [],
      };
      for (const message of messagesByFacility[hlabNum]) {
        const body: GenerateImmediateReportMessage = message.body;
        if (!pdf.alerts.includes(body.id)) {
          pdf.alerts.push(body.id);
        }
      }

      if (pdf.alerts.length > 0) {
        context.log.info('Create immediate PDF:', hlabNum, pdf);
        const rightFaxData: RightFax[] = await apiClient.generateImmediatePdf(pdf);

        context.log.info('Generation PDF for:', pdf);
        context.log.info(`Have generate: ${rightFaxData.length} RightFaxJobs`);

        if (!rightFaxData.length) {
          context.log.info(`No RightFax data to print. Unable to find print/fax info for immediate report`);
          continue;
        }

        serviceBusBuffer.sendToServiceBusTopic(process.env.RIGHT_FAX_JOB_REPORT_TOPIC, rightFaxData);
      } else {
        context.log.info('No PDF to create');
      }
    }
    await serviceBusBuffer.execute();
  } catch (e) {
    // idempotency required in th API
    await messageRetryHandler.tryRetry(...queueMessages);
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGenerateImmediatePdfFunction',
        errorText: 'An exception occurred while calling the API to create a pdf (generateImmediatePdf())',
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

export default HandleGenerateImmediatePdfFunction;
