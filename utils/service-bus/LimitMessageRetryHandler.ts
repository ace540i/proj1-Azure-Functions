import { ServiceBusReceivedMessage, ServiceBusReceiver, ServiceBusSender, ServiceBusMessage } from '@azure/service-bus';
import moment from 'moment';
import { MessageRetryHandler, RetryableMessageMetadata } from './serviceBus';

export default class LimitMessageRetryHandler<T> implements MessageRetryHandler {
  constructor(private receiver: ServiceBusReceiver, private sender: ServiceBusSender, private limit = 10) {}

  async tryRetry(message: ServiceBusReceivedMessage): Promise<void> {
    const applicationProperties: RetryableMessageMetadata = (message.applicationProperties as unknown) as RetryableMessageMetadata;
    let retryCount = applicationProperties.retryCount ?? 0;
    if (retryCount >= this.limit) {
      await this.receiver.deadLetterMessage(message);
    }
    ++retryCount;
    const exponentialBackoffMinutes = retryCount ? retryCount * 5 : 5;
    const newMessage: ServiceBusMessage = {
      body: message.body,
      applicationProperties: {
        retryCount,
      },
    };
    await this.sender.scheduleMessages(
      newMessage,
      moment(message.enqueuedTimeUtc).add(exponentialBackoffMinutes, 'm').toDate(),
    );
  }
}
