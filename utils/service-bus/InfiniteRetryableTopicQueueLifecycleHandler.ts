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
import queueOrTopicTotalMessageCount from '../../ServiceBusResourceMonitorFunction/utils/queueOrTopicTotalMessageCount';
import { getServiceBusManager, MessageLifecycleHandler } from './serviceBus';
import ServiceBusManager from './ServiceBusManager';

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
  private errorMessages?: ServiceBusReceivedMessage[];
  private receiversCache: { [queueOrTopic: string]: ServiceBusReceiver[] } = {};
  private sender: ServiceBusSender;

  constructor(
    private topicOrQueue: string,
    private souscription?: string,
    public context?: Context,
    private subject?: 'topic' | 'queue',
  ) {
    const sbClient = new ServiceBusClient(process.env['AzureWebJobsServiceBus']);
    // connection created one first use
    this.sender = sbClient.createSender(topicOrQueue);
    this.successMessages = [];
    this.errorMessages = [];
    this.context = context;
    this.subject = subject;
  }

  /**
   * get and handle messages lifecycle
   * @param maxMessages maximum count of returned messages @default Infinity
   * @param maxEnqueuedTimeUtc max message enqueued time
   * @param isDeadLetteringActive switching on deadLetter messages
   * @returns the read messages
   */
  async getMessages(
    maxMessages = Infinity,
    isDeadLetteringActive = false,
    maxEnqueuedTimeUtc = new Date(),
  ): Promise<ServiceBusReceivedMessage[]> {
    const data: ServiceBusReceivedMessage[] = [];
    let isDone = false;
    try {
      do {
        const { receiver, lastIndex } = this.getNextMessageReceiver(data.length, isDeadLetteringActive);
        const serviceBusManager: ServiceBusManager = getServiceBusManager();
        const beforeCount = await queueOrTopicTotalMessageCount(
          this.context,
          serviceBusManager,
          this.subject,
          this.topicOrQueue,
        );
        this.context.log.info('before receiveMessages: ', this.topicOrQueue, 'count: ', beforeCount);

        const batchSize =
          data.length - 1 + InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE <= lastIndex
            ? InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE
            : lastIndex - (data.length - 1);
        const messages = await receiver.receiveMessages(batchSize, {
          maxWaitTimeInMs: InfiniteRetryableTopicQueueLifecycleHandler.MAX_WAIT_TIME_MS,
        });
        const afterCount = await queueOrTopicTotalMessageCount(
          this.context,
          serviceBusManager,
          this.subject,
          this.topicOrQueue,
        );
        this.context.log.info('after receiveMessages: ', this.topicOrQueue, 'count: ', afterCount);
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
  async completeMessages(completeOnlySuccessMessages = false, isDeadLetteringActive = false): Promise<void> {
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
            const { receiver } = this.getNextMessageReceiver(i * chunkSize + index, isDeadLetteringActive);
            await receiver.completeMessage(message);
            // add a 12ms delay here to limit the service bus throughput under 1000 operations / second
            await delay(12);
          } catch (error) {
            failing.push(message);
          }
        }),
      );
    }

    this.queueMessages = [];
    this.successMessages = [];
    this.errorMessages = [];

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
  async tryRetry(retryOnlyFailed = false, isDeadLetteringActive = false): Promise<void> {
    const chunkSize = InfiniteRetryableTopicQueueLifecycleHandler.BATCH_SIZE;
    const messages: ServiceBusReceivedMessage[] = retryOnlyFailed
      ? _.difference(this.queueMessages, this.successMessages)
      : this.queueMessages;

    const messageChunks = chunk(messages, chunkSize);

    try {
      for (let i = 0; i < messageChunks.length; i++) {
        await Promise.all(
          messageChunks[i].map(async (message, index) => {
            const { receiver } = this.getNextMessageReceiver(i * chunkSize + index, isDeadLetteringActive);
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
      this.errorMessages = [];
    }
  }

  appendMessages(listType: 'error' | 'success', messages: ServiceBusReceivedMessage[]): void {
    if (listType === 'error') {
      this.errorMessages.push(...messages);
      return;
    }

    this.successMessages.push(...messages);
  }

  getMessagesByType(listType: 'error' | 'success' | 'total'): ServiceBusReceivedMessage[] {
    if (listType === 'error') {
      return this.errorMessages;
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
    isDeadLetteringActive = false,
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
      if (isDeadLetteringActive) options.subQueueType = 'deadLetter';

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
