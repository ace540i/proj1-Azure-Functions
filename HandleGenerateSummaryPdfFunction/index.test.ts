import { Context } from '@azure/functions';
import handleGenerateSummaryPdf from './index';
import * as apiClient from '../services/api-client';
import * as serviceBus from '../utils/service-bus/serviceBus';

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
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([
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
      generateSummaryPdf: jest.spyOn(apiClient, 'generateSummaryPdf').mockResolvedValue(true),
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
  });
});
