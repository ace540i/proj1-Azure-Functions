import { AzureFunction, Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, ProblemReportEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';

describe('Function: Handle Generate PL ECMPD PDF', () => {
  const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();
  jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);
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
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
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
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await generatePlEcmpdPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.ECMPD);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should retry messages on error', async (done) => {
    const messages = getMessages([{ id: 123 }, { id: 456 }]);
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(messages),
      generatePdf: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };
    const testError = new Error('test');
    spy.generatePdf.mockRejectedValue(testError);
    try {
      await generatePlEcmpdPdf(context);
      done.fail();
    } catch (error) {
      // then
      expect(error).toEqual(testError);
      expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalled();
      done();
    }
  });
});
