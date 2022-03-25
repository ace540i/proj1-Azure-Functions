import { AzureFunction, Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, ProblemReportEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';
import * as groupProblems from './utils/group-problems';

describe('Function: Handle Generate PL MPD PDF', () => {
  const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();
  jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();
  context.log.verbose = jest.fn();

  // describe cant be async so dynamic module import is done in beforeAll
  let generatePlMpdPdf: AzureFunction;
  beforeAll(async () => {
    process.env.PL_REPORT_MPD_QUEUE = 'test'; // BAD should be handled diferently
    const { default: defaultExport } = await import('./index');
    generatePlMpdPdf = defaultExport;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the pl mpd report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.MPD,
    };

    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [123, 456] }),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessage: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await generatePlMpdPdf(context);

    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.MPD);
    expect(spy.groupProblemIds).toHaveBeenCalledWith([{ id: 123 }, { id: 456 }]);
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
    expect(spy.completeMessage).toHaveBeenCalled();
  });

  it('should not call api if no problem is in the queue', async () => {
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue([]),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [] }),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessage: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await generatePlMpdPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.MPD);
    expect(spy.groupProblemIds).toHaveBeenCalledWith([]);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessage).toHaveBeenCalled();
  });

  it('should retry on error', async (done) => {
    const queueMessages = getMessages([{ id: 123 }, { id: 456 }]);
    const testError = new Error('test');
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(queueMessages),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [123, 456] }),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf').mockRejectedValue(new Error('test')),
      loggerInfo: jest.spyOn(context.log, 'info'),
      tryRetry: messageLifecycleHandlerMock.tryRetry,
    };
    try {
      await generatePlMpdPdf(context);
      done.fail();
    } catch (error) {
      expect(error).toEqual(testError);
      expect(spy.tryRetry).toHaveBeenCalled();
      done();
    }
  });
});
