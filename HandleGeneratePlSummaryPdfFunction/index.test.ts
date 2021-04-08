import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import handleGenerateSummaryPlPdf from './index';
import * as apiClient from '../services/api-client';
import { ICreatePlPdf } from '../types';
import * as serviceBus from '../utils/serviceBus';
import PlPdfService from '../services/PlPdfService';

describe('Function: Handle Generate Summary PL PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with alerts ID for create the summary pl report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      template: 'pl',
    };

    process.env.PL_REPORT_SUMMARY_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([{ id: 123 }, { id: 456 }]),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await handleGenerateSummaryPlPdf(context);

    expect(spy.PlPdfService).toHaveBeenCalledWith(context, 'test', 'pl');
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
  });

  it('should not call api if no problem is in the queue', async () => {
    process.env.PL_REPORT_SUMMARY_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
    };

    await handleGenerateSummaryPlPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, 'test', 'pl');
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
  });
});
