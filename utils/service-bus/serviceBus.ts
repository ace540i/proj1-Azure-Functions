import { Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import LimitedRetryableTopicQueueLifecycleHandler from './LimitedRetryableTopicQueueLifecycleHandler';

export interface MessageLifecycleHandler {
  tryRetry(): Promise<void>;
  context?: Context;
  getMessages(maxMessage?: number): Promise<ServiceBusReceivedMessage[]>;
  completeMessages(): Promise<void>;
}

export const getMessageLifecycleHandler = (
  topicOrQueue: string,
  souscription?: string,
  context?: Context,
): MessageLifecycleHandler => {
  return new LimitedRetryableTopicQueueLifecycleHandler(topicOrQueue, souscription, context, 10);
};
