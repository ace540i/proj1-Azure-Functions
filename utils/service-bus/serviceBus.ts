import { Context } from '@azure/functions';
import { ServiceBusClient, ServiceBusReceivedMessage } from '@azure/service-bus';

export interface MessageRetryHandler {
  tryRetry(message: ServiceBusReceivedMessage): Promise<void>;
}

export interface RetryableMessageMetadata {
  retryCount: number;
}

export const getQueueMessages = async <T = any>(
  queue: string,
  context?: Context,
  maxMessage = 10,
): Promise<Array<T>> => {
  const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
  const data: T[] = [];

  try {
    const receiver = sbClient.createReceiver(queue, { receiveMode: 'peekLock' });
    let isDone = false;

    while (!isDone) {
      const messages = await receiver.receiveMessages(maxMessage);

      if (messages.length === 0) {
        isDone = true;
      } else {
        for (const message of messages) {
          if (message && message.body) {
            data.push(message.body);
          }
        }
      }
    }

    await receiver.close();
  } catch (err) {
    context?.log.error('[SERVICE_BUS] Error occurred: ', err);
  }
  return data;
};
