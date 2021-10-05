import { Context } from '@azure/functions';
import {
  delay,
  ServiceBusClient,
  ServiceBusReceivedMessage,
  ServiceBusReceiver,
  ServiceBusSender,
} from '@azure/service-bus';
import LimitMessageRetryHandler from './LimitMessageRetryHandler';
const CONNECTION_PEEK_MESSAGE_LIMIT = 1000;
const MESSAGE_COUNT_LIMIT = 15000;
export interface MessageRetryHandler {
  tryRetry(...message: ServiceBusReceivedMessage[]): Promise<void>;
}

const sendersCache: { [queueOrTopic: string]: ServiceBusSender } = {};
const receiversCache: { [queueOrTopic: string]: ServiceBusReceiver[] } = {};

/**
 * return the next receiver to be used to receive nth message from a service bus entity(queueorTopic)
 * As a single receiver can proceed only 1000 unsettled messages at a time, multiple receivers are required
 * This functions returns the one required for receiving the nthMessage index element of a message batch
 * indicating which is the last index he can proceed
 * @param queueOrTopic
 * @param nthMessageIndex the next nthMessage 0 based index
 * @returns the next usable receiver
 */
const getNextMessageReceiver = (
  queueOrTopic: string,
  nthMessageIndex = 0,
): {
  receiver: ServiceBusReceiver;
  lastIndex: number;
} => {
  const startOffsetNthReceiver = Math.floor(nthMessageIndex / CONNECTION_PEEK_MESSAGE_LIMIT);
  const receiverIndex = startOffsetNthReceiver;
  const cachedReceivers = receiversCache[queueOrTopic];
  // each receiver can maintain a limited number of 1000 unsettled messages
  if (cachedReceivers && cachedReceivers[receiverIndex]) {
    return {
      receiver: cachedReceivers[receiverIndex],
      lastIndex: (receiverIndex + 1) * CONNECTION_PEEK_MESSAGE_LIMIT - 1,
    };
  } else {
    // overstep the limit creating a new connection(with its own receiver)
    const updatedCachedReceivers = cachedReceivers ?? [];
    const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
    const receiver = sbClient.createReceiver(queueOrTopic, {
      receiveMode: 'peekLock',
      maxAutoLockRenewalDurationInMs: 1800000,
    });
    updatedCachedReceivers.push(receiver);
    receiversCache[queueOrTopic] = updatedCachedReceivers;
    return { receiver, lastIndex: updatedCachedReceivers.length * CONNECTION_PEEK_MESSAGE_LIMIT - 1 };
  }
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
    let isDone = false;
    do {
      const { receiver, lastIndex } = getNextMessageReceiver(queue, data.length);
      const batchSize = data.length - 1 + maxMessage <= lastIndex ? maxMessage : lastIndex - (data.length - 1);
      const messages = await receiver.receiveMessages(batchSize);
      for (const message of messages) {
        if (message) {
          data.push(message);
        }
      }
      // add a 12ms delay here to limit the service bus throughput under 1000 operations / second
      await delay(12);
      const mostRecentMessageTime = messages[messages.length - 1]?.enqueuedTimeUtc;
      /*
       * some messages in the received batch can exceed the date,
       * just want to avoid infinite loading
       */
      if (
        messages.length === 0 ||
        (mostRecentMessageTime && mostRecentMessageTime > maxEnqueuedTimeUtc) ||
        data.length > MESSAGE_COUNT_LIMIT
      ) {
        isDone = true;
      }
    } while (!isDone);
  } catch (err) {
    context?.log.error('[SERVICE_BUS] Error occurred: ', err);
  }
  return data;
};

export const getMessageRetryHandler = (topicOrQueue: string, context?: Context): MessageRetryHandler => {
  const receivers = getNextMessageReceiver(topicOrQueue, 0);
  const sender = getSender(topicOrQueue);
  // unused temporary code
  return new LimitMessageRetryHandler(receivers[0], sender, context);
};

export const completeMessages = async (
  topicOrQueue: string,
  ...messages: ServiceBusReceivedMessage[]
): Promise<void> => {
  for (let i = 0; i < messages.length; i++) {
    const { receiver } = getNextMessageReceiver(topicOrQueue, i);
    try {
      await receiver.completeMessage(messages[i]);
      // add a 12ms delay here to limit the service bus throughput under 1000 operations / second
      await delay(12);
    } catch (e) {
      console.error('error completing messages', e);
    }
  }
};
