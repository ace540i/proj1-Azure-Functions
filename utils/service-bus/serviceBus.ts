import { Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import InfiniteRetryableTopicQueueLifecycleHandler from './InfiniteRetryableTopicQueueLifecycleHandler';
import ServiceBusManager from './ServiceBusManager';

export interface MessageLifecycleHandler {
  tryRetry(retryOnlyFailed?: boolean, isDeadLetteringActive?: boolean): Promise<void>;
  context?: Context;
  getMessages(maxMessage?: number, isDeadLetteringActive?: boolean): Promise<ServiceBusReceivedMessage[]>;
  completeMessages(completeOnlySuccessMessages?: boolean, isDeadLetteringActive?: boolean): Promise<void>;
  appendMessages(listType: 'error' | 'success', messages: ServiceBusReceivedMessage[]): void;
  getMessagesByType(listType: 'error' | 'success' | 'total'): ServiceBusReceivedMessage[];
}

export const getMessageLifecycleHandler = (
  topicOrQueue: string,
  souscription?: string,
  context?: Context,
  subject?: 'topic' | 'queue',
): MessageLifecycleHandler => {
  return new InfiniteRetryableTopicQueueLifecycleHandler(topicOrQueue, souscription, context, subject);
};

export const getServiceBusManager = (context?: Context): ServiceBusManager => {
  return new ServiceBusManager(context);
};
