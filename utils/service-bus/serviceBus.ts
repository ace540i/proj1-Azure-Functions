import { Context } from '@azure/functions';
import { ServiceBusClient, ServiceBusReceivedMessage, ServiceBusSender, ServiceBusReceiver } from '@azure/service-bus';
import LimitedRetryableTopicQueueLifecycleHandler from './LimitedRetryableTopicQueueLifecycleHandler';

export interface MessageLifecycleHandler {
  tryRetry(): Promise<void>;
  context?: Context;
  getMessages(maxMessage?: number): Promise<ServiceBusReceivedMessage[]>;
  completeMessages(): Promise<void>;
}

const sendersCache: { [queueOrTopic: string]: ServiceBusSender } = {};
const receiversCache: { [queueOrTopic: string]: ServiceBusReceiver } = {};

export const getReceiver = (queueOrTopic: string, souscription?: string): ServiceBusReceiver => {
  const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
  const key = `${queueOrTopic}-${souscription}`;
  let receiver = receiversCache[key];
  if (!receiver) {
    // one call without condition can be done with undefined souscription probably but sound more readable that way
    if (souscription) {
      receiver = sbClient.createReceiver(queueOrTopic, souscription, { receiveMode: 'peekLock' });
    } else {
      receiver = sbClient.createReceiver(queueOrTopic, { receiveMode: 'peekLock' });
    }
  }

  receiversCache[key] = receiver;
  return receiver;
};

export const getSender = (queueOrTopic: string): ServiceBusSender => {
  const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
  const sender = sendersCache[queueOrTopic] ?? sbClient.createSender(queueOrTopic);
  sendersCache[queueOrTopic] = sender;
  return sender;
};

export const getMessageLifecycleHandler = (
  topicOrQueue: string,
  souscription?: string,
  context?: Context,
): MessageLifecycleHandler => {
  return new LimitedRetryableTopicQueueLifecycleHandler(topicOrQueue, souscription, context, 10);
};
