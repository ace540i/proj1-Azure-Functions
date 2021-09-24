import { Context } from '@azure/functions';
import { ServiceBusMessage, ServiceBusReceivedMessage, ServiceBusReceiver, ServiceBusSender } from '@azure/service-bus';
import moment from 'moment';
import { MessageRetryHandler } from './serviceBus';

interface RetryableMessageMetadata {
  retryCount: number;
}
export default class LimitMessageRetryHandler implements MessageRetryHandler {
  constructor(
    private receiver: ServiceBusReceiver,
    private sender: ServiceBusSender,
    public context?: Context,
    private limit = 10,
  ) {}

  async tryRetry(...messages: ServiceBusReceivedMessage[]): Promise<void> {
    try {
      for (const message of messages) {
        const applicationProperties: RetryableMessageMetadata = (message.applicationProperties as unknown) as RetryableMessageMetadata;
        let retryCount = applicationProperties?.retryCount ?? 0;

        if (retryCount >= this.limit) {
          await this.receiver.deadLetterMessage(message);
        }
        ++retryCount;
        const exponentialBackoffMinutes = retryCount * 2;
        const newMessage: ServiceBusMessage = {
          body: message.body,
          applicationProperties: {
            retryCount,
          },
        };
        await this.receiver.completeMessage(message);
        await this.sender.scheduleMessages(
          newMessage,
          moment(message.enqueuedTimeUtc).add(exponentialBackoffMinutes, 'm').toDate(),
        );
      }
    } catch (error) {
      this.context?.log.error('error retrying message:', error);
      throw error;
    }
  }
}
