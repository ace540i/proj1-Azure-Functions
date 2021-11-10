import ServiceBusBuffer from './ServiceBusBuffer';

const batchMessage = {
  tryAddMessage: jest.fn(),
};

const serviceBusSender = {
  sendMessages: jest.fn(),
  createMessageBatch: jest.fn().mockImplementation(() => batchMessage),
};
const serviceBusClientInstance = {
  createSender: jest.fn().mockReturnValue(serviceBusSender),
};

jest.mock('@azure/service-bus', () => ({
  ServiceBusClient: jest.fn().mockImplementation(() => serviceBusClientInstance),
}));

describe('ServiceBusBuffer', () => {
  let serviceBusBuffer: ServiceBusBuffer;
  beforeEach(() => {
    serviceBusSender.sendMessages.mockImplementation(() => Promise.resolve());
    serviceBusBuffer = new ServiceBusBuffer();
  });
  afterEach(() => {
    jest.clearAllMocks();
  });
  describe('sendToServiceBusTopic()-execute()', () => {
    it('should send the message to the topic', async () => {
      batchMessage.tryAddMessage.mockReturnValue(true);
      const message = { test: 1 };
      await serviceBusBuffer.sendToServiceBusTopic('test-topic', message).execute();
      expect(batchMessage.tryAddMessage).toHaveBeenCalledWith({ body: message });
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-topic');
      expect(serviceBusSender.sendMessages).toHaveBeenLastCalledWith(batchMessage);
    });
  });
  describe('sendBatchToServiceBusTopic()-execute()', () => {
    it('should send the messages to the topic', async () => {
      const messages = [{ test: 2 }, { test: 3 }];
      await serviceBusBuffer.sendBatchToServiceBusTopic('test-topic-2', messages).execute();
      batchMessage.tryAddMessage.mockReturnValue(true);
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-topic-2');
      expect(batchMessage.tryAddMessage).toHaveBeenCalledWith({ body: messages[0] });
      expect(batchMessage.tryAddMessage).toHaveBeenCalledWith({ body: messages[1] });
      expect(serviceBusSender.sendMessages).toHaveBeenCalledWith(batchMessage);
    });
  });

  describe('sendToServiceBusQueue()-execute()', () => {
    it('should send the message to the queue', async () => {
      batchMessage.tryAddMessage.mockReturnValue(true);
      const message = { test: 4 };
      await serviceBusBuffer.sendToServiceBusQueue('test-queue', message).execute();
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-queue');
      expect(batchMessage.tryAddMessage).toHaveBeenCalledWith({ body: message });
      expect(serviceBusSender.sendMessages).toHaveBeenLastCalledWith(batchMessage);
    });
  });
  describe('sendBatchToServiceBusQueue()-execute()', () => {
    it('should send the messages to the queue', async () => {
      batchMessage.tryAddMessage.mockReturnValue(true);
      const messages = [{ test: 5 }, { test: 6 }];
      await serviceBusBuffer.sendBatchToServiceBusQueue('test-queue-2', messages).execute();
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-queue-2');
      expect(batchMessage.tryAddMessage).toHaveBeenCalledWith({ body: messages[0] });
      expect(batchMessage.tryAddMessage).toHaveBeenCalledWith({ body: messages[1] });
      expect(serviceBusSender.sendMessages).toHaveBeenCalledWith(batchMessage);
    });
  });
  describe('execute()', () => {
    it('should send the messages batching', async () => {
      batchMessage.tryAddMessage.mockReturnValueOnce(true);
      batchMessage.tryAddMessage.mockReturnValueOnce(false);
      await serviceBusBuffer.sendBatchToServiceBusTopic('test-topic-2', [{ test: 2 }, { test: 3 }]).execute();
      expect(serviceBusClientInstance.createSender).toHaveBeenCalledWith('test-topic-2');
      expect(batchMessage.tryAddMessage).toHaveBeenCalledTimes(3);
      expect(serviceBusSender.sendMessages).toHaveBeenCalledTimes(2);
      expect(serviceBusSender.sendMessages).toHaveBeenNthCalledWith(1, batchMessage);
      expect(serviceBusSender.sendMessages).toHaveBeenNthCalledWith(2, batchMessage);
    });
  });
});
