import { Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { getMessages } from '../test-data/utils/service-bus';
import * as serviceBus from '../utils/service-bus/serviceBus';
import handleGenerateSummaryPdf from './index';

process.env.REPORT_SUMMARY_QUEUE = 'report-summary-queue';

describe('Function: Handle Generate Summary PDF', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  it('should call api with alerts ID for each facility', async () => {
    // given

    const spy = {
      getLatestQueueMessages: jest.spyOn(serviceBus, 'getLatestQueueMessages').mockResolvedValue(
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
      completeMessage: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    // when
    await handleGenerateSummaryPdf(context);

    // then

    expect(spy.getLatestQueueMessages).toHaveBeenCalledTimes(1);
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
});
