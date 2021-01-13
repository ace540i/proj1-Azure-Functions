import { Context } from '@azure/functions';
import handleGenerateSummaryPdf from './index';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';
import * as serviceBus from '../utils/serviceBus';

describe('Function: Handle Generate Summary PDF', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  it('should call api method with alerts ID for create the summary report', async () => {
    const pdf: ICreateSummaryPdf = {
      alerts: [123, 456],
    };

    process.env.REPORT_SUMMARY_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([{ id: 123 }, { id: 456 }]),
      generateSummaryPdf: jest.spyOn(apiClient, 'generateSummaryPdf').mockResolvedValue(true),
    };

    await handleGenerateSummaryPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generateSummaryPdf).toHaveBeenCalledWith(pdf);
  });
});
