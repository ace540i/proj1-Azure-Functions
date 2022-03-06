import { ServiceBusClient, ServiceBusReceivedMessage, ServiceBusReceiver, ServiceBusSender } from '@azure/service-bus';
import ServiceBusBuffer from '../../utils/service-bus/ServiceBusBuffer';
import { MessageLifecycleHandler } from '../../utils/service-bus/serviceBus';

export const getServiceBusBufferMock = (): jest.Mocked<Partial<ServiceBusBuffer>> => ({
  sendToServiceBusTopic: jest.fn(),
  sendBatchToServiceBusTopic: jest.fn(),
  sendToServiceBusQueue: jest.fn(),
  sendBatchToServiceBusQueue: jest.fn(),
  execute: jest.fn(),
});

export const getServiceBusSenderMock = (): jest.Mocked<ServiceBusSender> =>
  (({
    sendMessages: jest.fn(),
    scheduleMessages: jest.fn(),
  } as unknown) as jest.Mocked<ServiceBusSender>);

export const getServiceBusReceiverMock = (): jest.Mocked<ServiceBusReceiver> =>
  (({
    receiveMessages: jest.fn(),
    completeMessage: jest.fn(),
    deferMessage: jest.fn(),
    deadLetterMessage: jest.fn(),
  } as unknown) as jest.Mocked<ServiceBusReceiver>);

export const getServiceBusClientMock = (): jest.Mocked<Partial<ServiceBusClient>> => ({
  createSender: jest.fn(),
  createReceiver: jest.fn(),
});

export const getMessageLifecycleHandlerMock = (): jest.Mocked<MessageLifecycleHandler> => ({
  tryRetry: jest.fn(),
  completeMessages: jest.fn(),
  getMessages: jest.fn(),
  getMessagesByType: jest.fn(),
  appendMessages: jest.fn(),
});

export const getMessages = (bodies: any[]): ServiceBusReceivedMessage[] =>
  bodies.map(
    (body) =>
      (({
        body,
      } as unknown) as ServiceBusReceivedMessage),
  );
