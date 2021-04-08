import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import generatePlNctpPdf from './index';
import * as apiClient from '../services/api-client';
import { ICreatePlPdf } from '../types';
import * as serviceBus from '../utils/serviceBus';
import PlPdfService from '../services/PlPdfService';

describe('Function: Handle Generate PL NCTP PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with alerts ID for create the pl nctp report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      template: 'nctp',
    };

    process.env.PL_REPORT_NCTP_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([{ id: 123 }, { id: 456 }]),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await generatePlNctpPdf(context);

    expect(spy.PlPdfService).toHaveBeenCalledWith(context, 'test', 'nctp');
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
  });

  it('should not call api if no problem is in the queue', async () => {
    process.env.PL_REPORT_NCTP_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
    };

    await generatePlNctpPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, 'test', 'nctp');
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
  });
});
