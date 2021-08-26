import { QueueClient, ServiceBusClient, TopicClient } from '@azure/service-bus';
import ServiceBusBuffer from './ServiceBusBuffer';

const serviceBusSender = {
  sendBatch: jest.fn(),
};

const serviceBusClientInstance = ({
  createQueueClient: jest.fn(),
  createTopicClient: jest.fn(),
} as unknown) as jest.Mocked<ServiceBusClient>;

const serviceBusQueueTopicClient = {
  createSender: jest.fn(),
  close: jest.fn(),
};
jest.mock('@azure/service-bus');

describe('ServiceBusBuffer', () => {
  let serviceBusBuffer: ServiceBusBuffer;
  beforeEach(() => {
    const ServiceBusClientMocked = ServiceBusClient as jest.Mocked<typeof ServiceBusClient>;
    ServiceBusClientMocked.createFromConnectionString.mockReturnValue(serviceBusClientInstance);
    serviceBusClientInstance.createQueueClient.mockReturnValue(
      (serviceBusQueueTopicClient as unknown) as jest.Mocked<QueueClient>,
    );
    serviceBusClientInstance.createTopicClient.mockReturnValue(
      (serviceBusQueueTopicClient as unknown) as jest.Mocked<TopicClient>,
    );
    serviceBusQueueTopicClient.createSender.mockImplementation(() => serviceBusSender);
    serviceBusSender.sendBatch.mockImplementation(() => Promise.resolve());
    serviceBusBuffer = new ServiceBusBuffer();
  });
  describe('sendToServiceBusTopic()-execute()', () => {
    it('should send the message to the topic', async () => {
      await serviceBusBuffer.sendToServiceBusTopic('test-topic', { test: 1 }).execute();

      expect(serviceBusClientInstance.createTopicClient).toHaveBeenCalledWith('test-topic');
      expect(serviceBusSender.sendBatch).toHaveBeenLastCalledWith([{ body: { test: 1 } }]);
      expect(serviceBusQueueTopicClient.close).toHaveBeenCalled();
    });
  });
  describe('sendBatchToServiceBusTopic()-execute()', () => {
    it('should send the messages to the topic', async () => {
      await serviceBusBuffer.sendBatchToServiceBusTopic('test-topic-2', [{ test: 2 }]).execute();
      expect(serviceBusClientInstance.createTopicClient).toHaveBeenCalledWith('test-topic-2');
      expect(serviceBusSender.sendBatch).toHaveBeenLastCalledWith([{ body: { test: 2 } }]);
      expect(serviceBusQueueTopicClient.close).toHaveBeenCalled();
    });
  });

  describe('sendToServiceBusQueue()-execute()', () => {
    it('should send the message to the queue', async () => {
      await serviceBusBuffer.sendToServiceBusQueue('test-queue', { test: 3 }).execute();
      expect(serviceBusClientInstance.createQueueClient).toHaveBeenCalledWith('test-queue');
      expect(serviceBusSender.sendBatch).toHaveBeenLastCalledWith([{ body: { test: 3 } }]);
      expect(serviceBusQueueTopicClient.close).toHaveBeenCalled();
    });
  });
  describe('sendBatchToServiceBusQueue()-execute()', () => {
    it('should send the messages to the queue', async () => {
      await serviceBusBuffer.sendBatchToServiceBusQueue('test-queue-2', [{ test: 4 }]).execute();
      expect(serviceBusClientInstance.createQueueClient).toHaveBeenCalledWith('test-queue-2');
      expect(serviceBusSender.sendBatch).toHaveBeenLastCalledWith([{ body: { test: 4 } }]);
      expect(serviceBusQueueTopicClient.close).toHaveBeenCalled();
    });
  });
});
