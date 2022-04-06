import { AzureFunction, Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
import * as serviceBus from '../utils/service-bus/serviceBus';
import * as alerts from '../utils/alerts';

describe('Function: Handle Generate HCV Report Function', () => {
  const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();

  jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);

  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  // describe cant be async so dynamic module import is done in beforeAll
  let HandleGenerateHCVReportFunction: AzureFunction;

  const spyGlobal = {
    getMessagesByType: messageLifecycleHandlerMock.getMessagesByType.mockImplementation(
      () => [] as ServiceBusReceivedMessage[],
    ),
    appendMessages: messageLifecycleHandlerMock.appendMessages.mockImplementation(),
  };

  beforeAll(async () => {
    const { default: defaultExport } = await import('./index');
    HandleGenerateHCVReportFunction = defaultExport;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with alerts ID for create the HCV report', async () => {
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
      generateHCVReport: jest.spyOn(alerts, 'generateHCVReport').mockResolvedValue({
        successIds: [123, 456],
        errorIds: [],
      }),
    };

    await HandleGenerateHCVReportFunction(context);

    expect(spy.generateHCVReport).toBeCalledTimes(1);
    expect(spy.generateHCVReport).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);

    expect(spy.getQueueMessages).toHaveBeenCalled();

    expect(spy.loggerInfo).toBeCalledTimes(2);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should complete only success messages and retry error ones', async () => {
    const messages = getMessages([{ id: 111 }, { id: 112 }, { id: 112 }, { id: 113 }, { id: 114 }]);

    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(messages),
      loggerInfo: jest.spyOn(context.log, 'info'),
      generateHCVReport: jest.spyOn(alerts, 'generateHCVReport').mockResolvedValue({
        successIds: [111, 113, 114],
        errorIds: [112],
      }),
    };

    await HandleGenerateHCVReportFunction(context);

    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenCalledTimes(2);
    expect(messageLifecycleHandlerMock.completeMessages).toHaveBeenCalledWith(true);
    expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalledWith(true);

    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(1, 'success', [
      { body: { id: 111 } },
      { body: { id: 113 } },
      { body: { id: 114 } },
    ]);
    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(2, 'error', [
      { body: { id: 112 } },
      { body: { id: 112 } },
    ]);
  });
});
