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
import _, { chunk } from 'lodash';
import { MessageLifecycleHandler } from './serviceBus';

/* eslint-disable prettier/prettier */
/**
 * A stateful services handling the lifecycle of queue message <br>
 *
 * reading - completing | retrying
 * @description basic process :
 *
 * - The client code reads the messages from the queue with getMessages()
 * - The client code process the messages
 * - The client code completes the messages with completeMessages()
 * - In case of error the client code can decide to retry the messages with tryRetry()
 */
/* eslint-enable prettier/prettier */
export default class InfiniteRetryableTopicQueueLifecycleHandler implements MessageLifecycleHandler {
  private static MAX_WAIT_TIME_MS = 15000;
  private static BATCH_SIZE = 10;
  private static CONNECTION_PEEK_MESSAGE_LIMIT = 1000;
  private static MESSAGE_COUNT_LIMIT = 15000;
  private queueMessages?: ServiceBusReceivedMessage[];
  private successMessages?: ServiceBusReceivedMessage[];
  private errerMessages?: ServiceBusReceivedMessage[];
  private receiversCache: { [queueOrTopic: string]: ServiceBusReceiver[] } = {};
  private sender: ServiceBusSender;

  constructor(private topicOrQueue: string, private souscription?: string, public context?: Context) {
    const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
    // connection created one first use
    this.sender = sbClient.createSender(topicOrQueue);
    this.successMessages = [];
    this.errerMessages = [];
  }

  /**
   * get and handle messages lifecycle
   * @param maxMessages maximum count of returned messages @default Infinity
   * @param maxEnqueuedTimeUtc max message enqueued time
   * @returns the read messages
   */
  async getMessages(maxMessages = Infinity, maxEnqueuedTimeUtc = new Date()): Promise<ServiceBusReceivedMessage[]> {
    const data: ServiceBusReceivedMessage[] = [];
    let isDone = false;
    try {
      do {
        const { receiver, lastIndex } = this.getNextMessageReceiver(data.length);
        const batchSize =
          data.length - 1 + InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE <= lastIndex
            ? InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE
            : lastIndex - (data.length - 1);
        const messages = await receiver.receiveMessages(batchSize, {
          maxWaitTimeInMs: InfiniteRetryableTopicQueueLifecycleHandler.MAX_WAIT_TIME_MS,
        });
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
          data.length > InfiniteRetryableTopicQueueLifecycleHandler.MESSAGE_COUNT_LIMIT ||
          data.length >= maxMessages
        ) {
          isDone = true;
        }
      } while (!isDone);
      this.queueMessages = data;
      return data;
    } catch (error) {
      this.context?.log.error('[SERVICE_BUS] Error occurred: ', error);
      throw error;
    }
  }

  /**
   * complete the currently handled messages
   */
  async completeMessages(completeOnlySuccessMessages = false): Promise<void> {
    const failing: ServiceBusReceivedMessage[] = [];
    const chunkSize = InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE;
    const messages: ServiceBusReceivedMessage[] = completeOnlySuccessMessages
      ? this.successMessages
      : this.queueMessages;

    const messageChunks = chunk(messages, chunkSize);

    for (let i = 0; i < messageChunks.length; i++) {
      await Promise.all(
        messageChunks[i].map(async (message, index) => {
          try {
            const { receiver } = this.getNextMessageReceiver(i * chunkSize + index);
            await receiver.completeMessage(message);
            // add a 12ms delay here to limit the service bus throughput under 1000 operations / second
            await delay(12);
          } catch (error) {
            failing.push(message);
          }
        }),
      );
    }

    if (completeOnlySuccessMessages) {
      this.queueMessages = _.difference(this.queueMessages, this.successMessages);
    } else {
      this.queueMessages = [];
    }

    this.successMessages = [];
    this.errerMessages = [];

    if (failing.length > 0) {
      this.context?.log.error('error completing messages,', failing);
      throw new Error('error completing messages');
    }
  }

  /**
   * try to retry the currently handled messages by :
   * @1 send a copy of the original messages back to the queue (new messages)
   * @2 complete the previously created messages
   */
  async tryRetry(retryOnlyFailed = false): Promise<void> {
    const chunkSize = InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE;
    const messages: ServiceBusReceivedMessage[] = retryOnlyFailed
      ? _.difference(this.queueMessages, this.successMessages)
      : this.queueMessages;

    const messageChunks = chunk(messages, chunkSize);

    try {
      for (let i = 0; i < messageChunks.length; i++) {
        await Promise.all(
          messageChunks[i].map(async (message, index) => {
            const { receiver } = this.getNextMessageReceiver(i * chunkSize + index);
            const newMessage: ServiceBusMessage = {
              body: message.body,
            };

            await this.sender.sendMessages(newMessage);
            await receiver.completeMessage(message);
            await delay(12);
            this.queueMessages.splice(i, 1);
          }),
        );
      }
    } catch (error) {
      this.context?.log.error('error retrying message:', error);
      throw error;
    } finally {
      this.queueMessages = [];
      this.successMessages = [];
      this.errerMessages = [];
    }
  }

  appendMessages(listType: 'errer' | 'success', messages: ServiceBusReceivedMessage[]): void {
    if (listType === 'errer') {
      this.errerMessages.push(...messages);
      return;
    }

    this.successMessages.push(...messages);
  }

  getMessagesByType(listType: 'errer' | 'success' | 'total'): ServiceBusReceivedMessage[] {
    if (listType === 'errer') {
      return this.errerMessages;
    }

    if (listType === 'success') {
      return this.successMessages;
    }

    return this.queueMessages;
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
      nthMessageIndex / InfiniteRetryableTopicQueueLifecycleHandler.CONNECTION_PEEK_MESSAGE_LIMIT,
    );
    const receiverIndex = startOffsetNthReceiver;
    const cachedReceivers = this.receiversCache[this.topicOrQueue];
    // each receiver can maintain a limited number of 1000 unsettled messages
    if (cachedReceivers && cachedReceivers[receiverIndex]) {
      return {
        receiver: cachedReceivers[receiverIndex],
        lastIndex: (receiverIndex + 1) * InfiniteRetryableTopicQueueLifecycleHandler.CONNECTION_PEEK_MESSAGE_LIMIT - 1,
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
          updatedCachedReceivers.length * InfiniteRetryableTopicQueueLifecycleHandler.CONNECTION_PEEK_MESSAGE_LIMIT - 1,
      };
    }
  }
}
