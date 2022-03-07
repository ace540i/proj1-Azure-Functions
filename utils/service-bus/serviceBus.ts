import { Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import InfiniteRetryableTopicQueueLifecycleHandler from './InfiniteRetryableTopicQueueLifecycleHandler';

export interface MessageLifecycleHandler {
  tryRetry(retryOnlyFailed?: boolean): Promise<void>;
  context?: Context;
  getMessages(maxMessage?: number): Promise<ServiceBusReceivedMessage[]>;
  completeMessages(completeOnlySuccessMessages?: boolean): Promise<void>;
  appendMessages(listType: 'error' | 'success', messages: ServiceBusReceivedMessage[]): void;
  getMessagesByType(listType: 'error' | 'success' | 'total'): ServiceBusReceivedMessage[];
}

export const getMessageLifecycleHandler = (
  topicOrQueue: string,
  souscription?: string,
  context?: Context,
): MessageLifecycleHandler => {
  return new InfiniteRetryableTopicQueueLifecycleHandler(topicOrQueue, souscription, context);
};
