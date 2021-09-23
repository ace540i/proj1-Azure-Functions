import ServiceBusBuffer from '../../utils/service-bus/ServiceBusBuffer';

export const getServiceBusBufferMocks = (): jest.Mocked<Partial<ServiceBusBuffer>> => ({
  sendToServiceBusTopic: jest.fn(),
  sendBatchToServiceBusTopic: jest.fn(),
  sendToServiceBusQueue: jest.fn(),
  sendBatchToServiceBusQueue: jest.fn(),
  execute: jest.fn(),
});
