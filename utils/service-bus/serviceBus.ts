import { Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import InfiniteRetryableTopicQueueLifecycleHandler from './InfiniteRetryableTopicQueueLifecycleHandler';
import ServiceBusManager from './ServiceBusManager';

export interface MessageLifecycleHandler {
  tryRetry(): Promise<void>;
  context?: Context;
  getMessages(maxMessage?: number, isDeadLetteringActive?: boolean): Promise<ServiceBusReceivedMessage[]>;
  completeMessages(): Promise<void>;
}

export const getMessageLifecycleHandler = (
  topicOrQueue: string,
  souscription?: string,
  context?: Context,
): MessageLifecycleHandler => {
  return new InfiniteRetryableTopicQueueLifecycleHandler(topicOrQueue, souscription, context);
};

export const getServiceBusManager = (context?: Context): ServiceBusManager => {
  return new ServiceBusManager(context);
};
