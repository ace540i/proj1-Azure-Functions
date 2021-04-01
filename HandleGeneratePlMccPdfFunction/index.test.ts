import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import generatePlMccPdf from './index';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPlPdf } from '../types';
import * as serviceBus from '../utils/serviceBus';

describe('Function: Handle Generate PL MCC PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with alerts ID for create the pl mcc report', async () => {
    const pdf: ICreateSummaryPlPdf = {
      ids: [123, 456],
    };

    process.env.PL_REPORT_MCC_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([{ id: 123 }, { id: 456 }]),
      generatePlMccPdf: jest.spyOn(apiClient, 'generatePlMccPdf').mockResolvedValue(true),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await generatePlMccPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlMccPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
  });

  it('should not call api if no problem is in the queue', async () => {
    process.env.PL_REPORT_MCC_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([]),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
    };

    await generatePlMccPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
  });
});
