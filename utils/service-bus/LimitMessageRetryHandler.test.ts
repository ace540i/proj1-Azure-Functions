import { ServiceBusReceivedMessage, ServiceBusReceiver, ServiceBusSender } from '@azure/service-bus';
import { getServiceBusReceiverMock, getServiceBusSenderMock } from '../../test-data/utils/service-bus';
import LimitMessageRetryHandler from './LimitMessageRetryHandler';

describe('LimitMessageRetyHandler', () => {
  let limitMessageRetryHandler: LimitMessageRetryHandler;
  let serviceBusSenderMock: jest.Mocked<ServiceBusSender>;
  let serviceBusReceiverMock: jest.Mocked<ServiceBusReceiver>;

  beforeEach(() => {
    serviceBusReceiverMock = getServiceBusReceiverMock();
    serviceBusSenderMock = getServiceBusSenderMock();
    limitMessageRetryHandler = new LimitMessageRetryHandler(
      serviceBusReceiverMock,
      serviceBusSenderMock,
      undefined,
      10,
    );
  });
  describe('tryRetry()', () => {
    it('should send a new late scheduled message when the message has not reached the retry limit', async () => {
      const message = ({
        body: {
          a: 1,
          b: 3,
        },
      } as unknown) as ServiceBusReceivedMessage;
      await limitMessageRetryHandler.tryRetry(message);
      expect(serviceBusReceiverMock.completeMessage).toHaveBeenCalledWith(message);
      expect(serviceBusSenderMock.scheduleMessages).toHaveBeenCalledWith(
        {
          body: message.body,
          applicationProperties: {
            retryCount: 1,
          },
        },
        expect.any(Date),
      );
    });

    it('should send the message to the deadLetter queue e when the message has reached the retry limit', async () => {
      const message = ({
        body: {
          a: 1,
          b: 3,
        },
        applicationProperties: {
          retryCount: 10,
        },
      } as unknown) as ServiceBusReceivedMessage;
      await limitMessageRetryHandler.tryRetry(message);
      expect(serviceBusReceiverMock.deadLetterMessage).toHaveBeenCalledWith(message);
    });
  });
});
