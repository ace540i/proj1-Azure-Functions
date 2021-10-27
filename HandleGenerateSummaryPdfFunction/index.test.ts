import { Context, AzureFunction } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { getMessages, getMessageLifecycleHandlerMock } from '../test-data/utils/service-bus';
import * as serviceBus from '../utils/service-bus/serviceBus';

describe('Function: Handle Generate Summary PDF', () => {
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
  let handleGenerateSummaryPdf: AzureFunction;
  beforeAll(async () => {
    process.env.REPORT_SUMMARY_QUEUE = 'report-summary-queue'; // BAD should be handled diferently
    const { default: defaultExport } = await import('./index');
    handleGenerateSummaryPdf = defaultExport;
  });

  it('should call api with alerts ID for each facility', async () => {
    // given

    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([
          {
            hlabNum: 'A100200',
            id: 123,
          },
          {
            hlabNum: 'A100200',
            id: 456,
          },
          {
            hlabNum: 'A100200',
            id: 678,
          },
          {
            hlabNum: 'A123111',
            id: 111,
          },
          {
            hlabNum: 'A123111',
            id: 112,
          },
        ]),
      ),
      generateSummaryPdf: jest.spyOn(apiClient, 'generateSummaryPdf').mockResolvedValue(true),
      completeMessage: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    // when
    await handleGenerateSummaryPdf(context);

    // then

    expect(spy.getQueueMessages).toHaveBeenCalledTimes(1);
    expect(spy.generateSummaryPdf).toHaveBeenCalledTimes(2);

    expect(spy.generateSummaryPdf).toHaveBeenCalledWith(
      expect.objectContaining({
        hlabNum: 'A100200',
        alerts: [123, 456, 678],
      }),
    );

    expect(spy.generateSummaryPdf).toHaveBeenCalledWith(
      expect.objectContaining({
        hlabNum: 'A123111',
        alerts: [111, 112],
      }),
    );
    expect(spy.completeMessage).toHaveBeenCalledTimes(1);
  });

  it('should retry messages on error', async (done) => {
    // given

    const queueMessages = getMessages([
      {
        hlabNum: 'A100200',
        id: 123,
      },
    ]);
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(queueMessages),
      generateSummaryPdf: jest.spyOn(apiClient, 'generateSummaryPdf').mockRejectedValue(new Error('test')),
      tryRetry: messageLifecycleHandlerMock.tryRetry,
    };

    // when
    try {
      await handleGenerateSummaryPdf(context);
      done.fail(); // not supposed to happen
    } catch (error) {
      // then
      expect(spy.tryRetry).toHaveBeenCalled();
      done();
    }
  });
});
