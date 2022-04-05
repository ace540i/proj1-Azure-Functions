import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import * as apiClient from '../services/api-client';
import { ICreateImmediatePdf } from '../types';
import { RightFax } from '../types/RightFax';
import { getMessageLifecycleHandler, MessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import ServiceBusBuffer from '../utils/service-bus/ServiceBusBuffer';
import { GenerateImmediateReportMessage, GroupedImmediateQueueMessages } from './types';

const QUEUE = process.env.IMMEDIATE_REPORT_QUEUE;
const serviceBusBuffer: ServiceBusBuffer = new ServiceBusBuffer();

const HandleGenerateImmediatePdfFunction: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler: MessageLifecycleHandler = getMessageLifecycleHandler(
    QUEUE,
    undefined,
    context,
    'queue',
  );
  context.log.info('ServiceBus queue trigger function for generate immediate PDF');
  serviceBusBuffer.context = context;

  const queueMessages = await messageLifecycleHandler.getMessages();
  const messages: GenerateImmediateReportMessage[] = queueMessages.map((queueMessage) => queueMessage.body);

  try {
    if (!queueMessages.length) {
      context.log.info('No queue messages for immediate PDF creation');
    }

    const messagesByFacility: GroupedImmediateQueueMessages = groupBy(messages, 'hlabNum');
    serviceBusBuffer.context = context;

    for (const hlabNum in messagesByFacility) {
      try {
        const pdf: ICreateImmediatePdf = {
          hlabNum: hlabNum,
          alerts: [],
        };

        for (const message of messagesByFacility[hlabNum]) {
          if (!pdf.alerts.includes(message.id)) {
            pdf.alerts.push(message.id);
          }
        }

        if (pdf.alerts.length > 0) {
          context.log.info('Create immediate PDF:', hlabNum, pdf);
          const rightFaxData: RightFax[] = await apiClient.generateImmediatePdf(pdf);

          context.log.info('Generation PDF for:', pdf);
          context.log.info(`Have generate: ${rightFaxData.length} RightFaxJobs`);

          if (!rightFaxData.length) {
            context.log.info(`No RightFax data to print. Unable to find print/fax info for immediate report`);
            messageLifecycleHandler.appendMessages(
              'success',
              queueMessages.filter((message) => message.body.hlabNum === hlabNum),
            );

            continue;
          }

          serviceBusBuffer.sendToServiceBusTopic(process.env.RIGHT_FAX_JOB_REPORT_TOPIC, rightFaxData);
        } else {
          context.log.info('No PDF to create');
        }

        messageLifecycleHandler.appendMessages(
          'success',
          queueMessages.filter((message) => message.body.hlabNum === hlabNum),
        );
      } catch (error) {
        context.log.error('[ERROR] Unable to generate PDF for hlabNum: ', hlabNum, ' - ', error.message);
        messageLifecycleHandler.appendMessages(
          'error',
          queueMessages.filter((message) => message.body.hlabNum === hlabNum),
        );
      }
    }

    context.log.info(
      'QueueMessages - Total: ',
      messageLifecycleHandler.getMessagesByType('total').length,
      ', Success: ',
      messageLifecycleHandler.getMessagesByType('success').length,
      ', Error: ',
      messageLifecycleHandler.getMessagesByType('error').length,
    );

    await serviceBusBuffer.execute();

    await messageLifecycleHandler.completeMessages(true);
    await messageLifecycleHandler.tryRetry(true);
  } catch (e) {
    // idempotency required in th API
    context.log.info(
      'QueueMessages - Total: ',
      messageLifecycleHandler.getMessagesByType('total').length,
      ', Success: ',
      messageLifecycleHandler.getMessagesByType('success').length,
      ', Error: ',
      messageLifecycleHandler.getMessagesByType('error').length,
    );
    await messageLifecycleHandler.tryRetry(true);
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
