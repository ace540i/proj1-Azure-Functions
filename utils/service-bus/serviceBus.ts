import { Context } from '@azure/functions';
import { ServiceBusClient, ServiceBusReceivedMessage, ServiceBusSender, ServiceBusReceiver } from '@azure/service-bus';
import LimitMessageRetryHandler from './LimitMessageRetryHandler';

export interface MessageRetryHandler {
  tryRetry(...message: ServiceBusReceivedMessage[]): Promise<void>;
}

const sendersCache: { [queueOrTopic: string]: ServiceBusSender } = {};
const receiversCache: { [queueOrTopic: string]: ServiceBusReceiver } = {};

const getReceiver = (queueOrTopic: string): ServiceBusReceiver => {
  const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
  const receiver = receiversCache[queueOrTopic] ?? sbClient.createReceiver(queueOrTopic, { receiveMode: 'peekLock' });
  receiversCache[queueOrTopic] = receiver;
  return receiver;
};

const getSender = (queueOrTopic: string): ServiceBusSender => {
  const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
  const sender = sendersCache[queueOrTopic] ?? sbClient.createSender(queueOrTopic);
  sendersCache[queueOrTopic] = sender;
  return sender;
};

export const getLatestQueueMessages = async <T = any>(
  queue: string,
  context?: Context,
  maxEnqueuedTimeUtc = new Date(),
  maxMessage = 10,
): Promise<Array<ServiceBusReceivedMessage>> => {
  const data: ServiceBusReceivedMessage[] = [];

  try {
    const receiver = getReceiver(queue);
    let isDone = false;

    do {
      const messages = await receiver.receiveMessages(maxMessage);
      for (const message of messages) {
        if (message) {
          data.push(message);
        }
      }
      const mostRecentMessageTime = messages[messages.length - 1]?.enqueuedTimeUtc;
      /*
       * some messages in the received batch can exceed the date,
       * just want to avoid infinite loading
       */
      if (messages.length === 0 || (mostRecentMessageTime && mostRecentMessageTime > maxEnqueuedTimeUtc)) {
        isDone = true;
      }
    } while (!isDone);
  } catch (err) {
    context?.log.error('[SERVICE_BUS] Error occurred: ', err);
  }
  return data;
};

export const getMessageRetryHandler = (topicOrQueue: string, context?: Context): MessageRetryHandler => {
  const receiver = getReceiver(topicOrQueue);
  const sender = getSender(topicOrQueue);
  return new LimitMessageRetryHandler(receiver, sender, context);
};

export const completeMessages = async (
  topicOrQueue: string,
  ...messages: ServiceBusReceivedMessage[]
): Promise<void> => {
  const receiver = getReceiver(topicOrQueue);
  for (const message of messages) {
    await receiver.completeMessage(message);
  }
};
