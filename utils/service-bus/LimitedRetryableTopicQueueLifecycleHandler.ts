import { Context } from '@azure/functions';
import { ServiceBusMessage, ServiceBusReceivedMessage } from '@azure/service-bus';
import moment from 'moment';
import { getReceiver, getSender, MessageLifecycleHandler } from './serviceBus';

interface RetryableMessageMetadata {
  retryCount: number;
}
export default class LimitedRetryableTopicQueueLifecycleHandler implements MessageLifecycleHandler {
  private static MAX_WAIT_TIME_MS = 15000;
  private static BATCH_SIZE = 10;

  private queueMessages?: ServiceBusReceivedMessage[];
  constructor(
    private topicOrQueue: string,
    private souscription?: string,
    public context?: Context,
    private limit: number = 5,
  ) {}
  async getMessages(maxMessages = Infinity): Promise<ServiceBusReceivedMessage[]> {
    let isDone = false;
    const receiver = getReceiver(this.topicOrQueue, this.souscription);
    const data: ServiceBusReceivedMessage[] = [];

    try {
      do {
        let messagesToRead = LimitedRetryableTopicQueueLifecycleHandler.BATCH_SIZE;
        if (maxMessages - data.length < LimitedRetryableTopicQueueLifecycleHandler.BATCH_SIZE) {
          messagesToRead = maxMessages - data.length;
        }

        const messages = await receiver.receiveMessages(messagesToRead, {
          maxWaitTimeInMs: LimitedRetryableTopicQueueLifecycleHandler.MAX_WAIT_TIME_MS,
        });

        if (messages.length === 0) {
          isDone = true;
        }
        data.push(...messages);
      } while (!isDone && maxMessages - data.length > 0);
    } catch (err) {
      this.context?.log.error('[SERVICE_BUS] Error occurred: ', err);
    }
    this.queueMessages = data;
    return data;
  }
  async completeMessages(): Promise<void> {
    const receiver = getReceiver(this.topicOrQueue, this.souscription);
    for (const message of this.queueMessages) {
      await receiver.completeMessage(message);
    }
  }

  async tryRetry(): Promise<void> {
    const receiver = getReceiver(this.topicOrQueue, this.souscription);
    const sender = getSender(this.topicOrQueue);
    try {
      for (const message of this.queueMessages) {
        const applicationProperties: RetryableMessageMetadata = (message.applicationProperties as unknown) as RetryableMessageMetadata;
        let retryCount = applicationProperties?.retryCount ?? 0;

        if (retryCount >= this.limit) {
          await receiver.deadLetterMessage(message);
        } else {
          ++retryCount;
          const exponentialBackoffSeconds = retryCount * 60;
          const newMessage: ServiceBusMessage = {
            body: message.body,
            applicationProperties: {
              retryCount,
            },
          };
          await receiver.completeMessage(message);
          await sender.scheduleMessages(newMessage, moment().add(exponentialBackoffSeconds, 's').toDate());
        }
      }
    } catch (error) {
      this.context?.log.error('error retrying message:', error);
      throw error;
    }
  }
}
