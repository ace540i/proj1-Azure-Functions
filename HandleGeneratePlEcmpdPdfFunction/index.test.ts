import { AzureFunction, Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessageRetryHandlerMock, getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, ProblemReportEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';

describe('Function: Handle Generate PL ECMPD PDF', () => {
  const messageRetryHandlerMock = getMessageRetryHandlerMock();
  jest.spyOn(serviceBus, 'getMessageRetryHandler').mockReturnValue(messageRetryHandlerMock);
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  // describe cant be async so dynamic module import is done in beforeAll
  let generatePlEcmpdPdf: AzureFunction;
  beforeAll(async () => {
    process.env.PL_REPORT_ECMPD_QUEUE = 'test'; // BAD should be handled diferentlty
    const { default: defaultExport } = await import('./index');
    generatePlEcmpdPdf = defaultExport;
  });
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the pl ECMPD report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.ECMPD,
    };

    const spy = {
      getQueueMessages: jest
        .spyOn(serviceBus, 'getQueueMessages')
        .mockResolvedValue(getMessages([{ id: 123 }, { id: 456 }])),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessages: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlEcmpdPdf(context);

    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.ECMPD);
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should not call api if no problem is in the queue', async () => {
    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessages: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlEcmpdPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.ECMPD);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should retry messages on error', async () => {
    const messages = getMessages([{ id: 123 }, { id: 456 }]);
    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue(messages),
      generatePdf: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };
    spy.generatePdf.mockRejectedValue(new Error('test'));
    await generatePlEcmpdPdf(context);
    expect(messageRetryHandlerMock.tryRetry).toHaveBeenCalledWith(...messages);
  });
});
