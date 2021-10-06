import { Context } from '@azure/functions';
import {
  delay,
  ServiceBusClient,
  ServiceBusMessage,
  ServiceBusReceivedMessage,
  ServiceBusReceiver,
  ServiceBusReceiverOptions,
  ServiceBusSender,
} from '@azure/service-bus';
import moment from 'moment';
import { MessageLifecycleHandler } from './serviceBus';

interface RetryableMessageMetadata {
  retryCount: number;
}
export default class LimitedRetryableTopicQueueLifecycleHandler implements MessageLifecycleHandler {
  private static MAX_WAIT_TIME_MS = 15000;
  private static BATCH_SIZE = 10;
  private static CONNECTION_PEEK_MESSAGE_LIMIT = 1000;
  private static MESSAGE_COUNT_LIMIT = 15000;
  private queueMessages?: ServiceBusReceivedMessage[];
  private receiversCache: { [queueOrTopic: string]: ServiceBusReceiver[] } = {};
  private sender: ServiceBusSender;
  constructor(
    private topicOrQueue: string,
    private souscription?: string,
    public context?: Context,
    private limit: number = 5,
  ) {
    const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
    // connection created one first use
    this.sender = sbClient.createSender(topicOrQueue);
  }

  /**
   * return the next receiver to be used to receive nth message from a service bus entity(queueorTopic)
   * As a single receiver can proceed only 1000 unsettled messages at a time, multiple receivers are required
   * This functions returns the one required for receiving the nthMessage index element of a message batch
   * indicating which is the last index he can proceed
   * @param queueOrTopic
   * @param nthMessageIndex the next nthMessage 0 based index
   * @returns the next usable receiver
   */
  private getNextMessageReceiver(
    nthMessageIndex = 0,
  ): {
    receiver: ServiceBusReceiver;
    lastIndex: number;
  } {
    const startOffsetNthReceiver = Math.floor(
      nthMessageIndex / LimitedRetryableTopicQueueLifecycleHandler.CONNECTION_PEEK_MESSAGE_LIMIT,
    );
    const receiverIndex = startOffsetNthReceiver;
    const cachedReceivers = this.receiversCache[this.topicOrQueue];
    // each receiver can maintain a limited number of 1000 unsettled messages
    if (cachedReceivers && cachedReceivers[receiverIndex]) {
      return {
        receiver: cachedReceivers[receiverIndex],
        lastIndex: (receiverIndex + 1) * LimitedRetryableTopicQueueLifecycleHandler.CONNECTION_PEEK_MESSAGE_LIMIT - 1,
      };
    } else {
      // overstep the limit creating a new connection(with its own receiver)
      const updatedCachedReceivers = cachedReceivers ?? [];
      const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
      const options: ServiceBusReceiverOptions = {
        receiveMode: 'peekLock',
        maxAutoLockRenewalDurationInMs: 1800000,
      };
      const receiver = this.souscription
        ? sbClient.createReceiver(this.topicOrQueue, this.souscription, options)
        : sbClient.createReceiver(this.topicOrQueue, options);
      updatedCachedReceivers.push(receiver);
      this.receiversCache[this.topicOrQueue] = updatedCachedReceivers;
      return {
        receiver,
        lastIndex:
          updatedCachedReceivers.length * LimitedRetryableTopicQueueLifecycleHandler.CONNECTION_PEEK_MESSAGE_LIMIT - 1,
      };
    }
  }

  async getMessages(maxMessages = Infinity, maxEnqueuedTimeUtc = new Date()): Promise<ServiceBusReceivedMessage[]> {
    const data: ServiceBusReceivedMessage[] = [];
    let isDone = false;
    try {
      do {
        const { receiver, lastIndex } = this.getNextMessageReceiver(data.length);
        const batchSize =
          data.length - 1 + LimitedRetryableTopicQueueLifecycleHandler.BATCH_SIZE <= lastIndex
            ? LimitedRetryableTopicQueueLifecycleHandler.BATCH_SIZE
            : lastIndex - (data.length - 1);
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
          data.length > LimitedRetryableTopicQueueLifecycleHandler.MESSAGE_COUNT_LIMIT ||
          data.length >= maxMessages
        ) {
          isDone = true;
        }
      } while (!isDone);
    } catch (err) {
      this.context?.log.error('[SERVICE_BUS] Error occurred: ', err);
    }
    this.queueMessages = data;
    return data;
  }
  async completeMessages(): Promise<void> {
    for (let i = 0; i < this.queueMessages.length; i++) {
      const message = this.queueMessages[i];
      const { receiver } = this.getNextMessageReceiver(i);
      try {
        await receiver.completeMessage(message);
        // add a 12ms delay here to limit the service bus throughput under 1000 operations / second
        await delay(12);
      } catch (e) {
        this.context?.log.error('error completing message', message.messageId);
      }
    }
  }

  async tryRetry(): Promise<void> {
    try {
      for (let i = 0; i < this.queueMessages.length; i++) {
        const message = this.queueMessages[i];
        const { receiver } = this.getNextMessageReceiver(i);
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
          await this.sender.scheduleMessages(newMessage, moment().add(exponentialBackoffSeconds, 's').toDate());
        }
      }
    } catch (error) {
      this.context?.log.error('error retrying message:', error);
      throw error;
    }
  }
}
