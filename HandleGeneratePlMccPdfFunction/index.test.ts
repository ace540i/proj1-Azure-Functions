import { AzureFunction, Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';
import * as groupProblems from './utils/group-problems';

describe('Function: Handle Generate PL MCC PDF', () => {
  const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();
  jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();
  context.log.verbose = jest.fn();

  // describe cant be async so dynamic module import is done in beforeAll
  let generatePlMccPdf: AzureFunction;
  beforeAll(async () => {
    process.env.PL_REPORT_MCC_QUEUE = 'test'; // BAD should be handled diferently
    const { default: defaultExport } = await import('./index');
    generatePlMccPdf = defaultExport;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the pl mcc report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.MCC,
    };

    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [123, 456], doneIds: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await generatePlMccPdf(context);

    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.MCC);
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should resolve problems ID and not generate reports', async () => {
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [], doneIds: [123, 456] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await generatePlMccPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [123, 456],
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'MCC SysResolved as Entered in Hlab',
    });
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.MCC);
    expect(spy.generatePlPdf).toHaveBeenCalledTimes(0);
    expect(spy.loggerInfo).toBeCalledTimes(2);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should not call api if no problem is in the queue', async () => {
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [], doneIds: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await generatePlMccPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.MCC);
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, []);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should retry on error', async (done) => {
    const messages = getMessages([{ id: 123 }, { id: 456 }]);
    const testError = new Error('test');
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(messages),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [123, 456], doneIds: [456] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockRejectedValue(testError),
      tryRetry: messageLifecycleHandlerMock.tryRetry,
    };
    try {
      await generatePlMccPdf(context);
      done.fail();
    } catch (error) {
      expect(error).toEqual(testError);
      expect(spy.tryRetry).toHaveBeenCalled();
      done();
    }
  });
});
