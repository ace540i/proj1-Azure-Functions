import { ServiceBusReceivedMessage } from '@azure/service-bus';
import { getMessages, getServiceBusReceiverMock, getServiceBusSenderMock } from '../../test-data/utils/service-bus';
import LimitedRetryableTopicQueueLifecycleHandler from './LimitedRetryableTopicQueueLifecycleHandler';

const serviceBusReceiverMock = getServiceBusReceiverMock();
const serviceBusSenderMock = getServiceBusSenderMock();
const serviceBusClientInstance = {
  createSender: jest.fn().mockReturnValue(serviceBusSenderMock),
  createReceiver: jest.fn().mockReturnValue(serviceBusReceiverMock),
};

jest.mock('@azure/service-bus', () => ({
  ServiceBusClient: jest.fn().mockImplementation(() => serviceBusClientInstance),
  delay: jest.fn().mockImplementation(() => Promise.resolve()),
}));

describe('LimitedRetryableTopicQueueLifecycleHandler', () => {
  let messageLifecycleHandler: LimitedRetryableTopicQueueLifecycleHandler;
  const testQueue = 'test-Queue';
  beforeEach(() => {
    messageLifecycleHandler = new LimitedRetryableTopicQueueLifecycleHandler(testQueue, 'souscription', undefined, 10);
  });
  afterEach(() => {
    jest.clearAllMocks();
  });
  describe('getMessages()', () => {
    it('should return the messages when limit is fixed', async () => {
      const firstMessages = getMessages(
        new Array(10).fill(0).map((_value, index) => ({
          a: index,
          b: -index,
        })),
      );
      const secondMessages = firstMessages;

      // 2 batges with same data just for testing purpose
      serviceBusReceiverMock.receiveMessages.mockResolvedValueOnce(firstMessages);
      serviceBusReceiverMock.receiveMessages.mockResolvedValueOnce(secondMessages);

      const queueMessages = await messageLifecycleHandler.getMessages(20);
      expect(serviceBusReceiverMock.receiveMessages).toHaveBeenCalledTimes(2);
      expect(queueMessages).toEqual([...firstMessages, ...secondMessages]);
    });

    it('should receive all the queue/topic messages when the maxMessages limit is not specified', async () => {
      const firstMessages = getMessages(
        new Array(10).fill(0).map((_value, index) => ({
          a: index,
          b: -index,
        })),
      );
      const lastMessages = firstMessages;
      // 2 batches with same data just for testing purpose
      serviceBusReceiverMock.receiveMessages.mockResolvedValueOnce(firstMessages);
      serviceBusReceiverMock.receiveMessages.mockResolvedValueOnce(lastMessages);
      serviceBusReceiverMock.receiveMessages.mockResolvedValueOnce([]);

      const queueMessages = await messageLifecycleHandler.getMessages();
      expect(serviceBusReceiverMock.receiveMessages).toHaveBeenCalledTimes(3);
      expect(queueMessages).toEqual([...firstMessages, ...lastMessages]);
    });
  });
  describe('tryRetry()', () => {
    it('should send a new delayed scheduled message when the message has not reached the retry limit', async () => {
      const messages = getMessages([
        {
          a: 1,
          b: 3,
        },
      ]);
      serviceBusReceiverMock.receiveMessages.mockResolvedValue(messages);

      await messageLifecycleHandler.getMessages(10);
      await messageLifecycleHandler.tryRetry();
      expect(serviceBusReceiverMock.completeMessage).toHaveBeenCalledWith(messages[0]);
      expect(serviceBusSenderMock.scheduleMessages).toHaveBeenCalledWith(
        {
          body: messages[0].body,
          applicationProperties: {
            retryCount: 1,
          },
        },
        expect.any(Date),
      );
    });

    it('should send the message to the deadLetter queue when the message has reached the retry limit', async () => {
      const messages = [
        ({
          body: {
            a: 1,
            b: 3,
          },
          applicationProperties: {
            retryCount: 10,
          },
        } as unknown) as ServiceBusReceivedMessage,
      ];
      serviceBusReceiverMock.receiveMessages.mockResolvedValue(messages);
      await messageLifecycleHandler.getMessages(10);
      await messageLifecycleHandler.tryRetry();
      expect(serviceBusReceiverMock.deadLetterMessage).toHaveBeenCalledWith(messages[0]);
    });
  });

  describe('completeMessages()', () => {
    it('should complete all the currently processed queue messages', async () => {
      const queueMessages = getMessages(
        new Array(10).fill(0).map((_value, index) => ({
          a: index,
          b: -index,
        })),
      );
      serviceBusReceiverMock.receiveMessages.mockResolvedValueOnce(queueMessages);
      await messageLifecycleHandler.getMessages(10);
      await messageLifecycleHandler.completeMessages();
      queueMessages.forEach((queueMessage) =>
        expect(serviceBusReceiverMock.completeMessage).toHaveBeenCalledWith(queueMessage),
      );
    });
  });
});
