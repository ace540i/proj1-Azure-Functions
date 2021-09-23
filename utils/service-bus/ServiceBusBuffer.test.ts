import ServiceBusBuffer from './ServiceBusBuffer';

const serviceBusSender = {
  sendMessages: jest.fn(),
};
const serviceBusClientInstance = {
  createSender: jest.fn().mockReturnValue(serviceBusSender),
};

jest.mock('@azure/service-bus', () => ({
  ServiceBusClient: jest.fn().mockImplementation(() => serviceBusClientInstance),
}));

describe.only('ServiceBusBuffer', () => {
  let serviceBusBuffer: ServiceBusBuffer;
  beforeEach(() => {
    serviceBusClientInstance.createSender.mockClear();
    serviceBusSender.sendMessages.mockClear();
    serviceBusSender.sendMessages.mockImplementation(() => Promise.resolve());
    serviceBusBuffer = new ServiceBusBuffer();
  });
  describe('sendToServiceBusTopic()-execute()', () => {
    it('should send the message to the topic', async () => {
      await serviceBusBuffer.sendToServiceBusTopic('test-topic', { test: 1 }).execute();

      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-topic');
      expect(serviceBusSender.sendMessages).toHaveBeenLastCalledWith({ body: { test: 1 } });
    });
  });
  describe('sendBatchToServiceBusTopic()-execute()', () => {
    it('should send the messages to the topic', async () => {
      await serviceBusBuffer.sendBatchToServiceBusTopic('test-topic-2', [{ test: 2 }, { test: 3 }]).execute();
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-topic-2');
      expect(serviceBusSender.sendMessages).toHaveBeenCalledWith({ body: { test: 2 } });
      expect(serviceBusSender.sendMessages).toHaveBeenCalledWith({ body: { test: 3 } });
    });
  });

  describe('sendToServiceBusQueue()-execute()', () => {
    it('should send the message to the queue', async () => {
      await serviceBusBuffer.sendToServiceBusQueue('test-queue', { test: 4 }).execute();
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-queue');
      expect(serviceBusSender.sendMessages).toHaveBeenLastCalledWith({ body: { test: 4 } });
    });
  });
  describe('sendBatchToServiceBusQueue()-execute()', () => {
    it('should send the messages to the queue', async () => {
      await serviceBusBuffer.sendBatchToServiceBusQueue('test-queue-2', [{ test: 5 }, { test: 6 }]).execute();
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-queue-2');
      expect(serviceBusSender.sendMessages).toHaveBeenCalledWith({ body: { test: 5 } });
      expect(serviceBusSender.sendMessages).toHaveBeenCalledWith({ body: { test: 6 } });
    });
  });
});
