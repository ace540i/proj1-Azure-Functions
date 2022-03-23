import { AzureFunction, Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, IProblemLogDTO, ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';
import * as groupProblems from './utils/group-problems';
const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();

jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);

describe('Function: Handle Generate Summary PL PDF', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;
  // describe cant be async so dynamic module import is done in beforeAll
  let handleGeneratePlDdovPdf: AzureFunction;

  const spyGlobal = {
    completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    getMessagesByType: messageLifecycleHandlerMock.getMessagesByType.mockImplementation(
      () => [] as ServiceBusReceivedMessage[],
    ),
    appendMessages: messageLifecycleHandlerMock.appendMessages.mockImplementation(),
  };

  beforeAll(async () => {
    process.env.PL_REPORT_DDOV_QUEUE = 'test'; // BAD should be handled diferentlty
    const { default: defaultExport } = await import('./index');
    handleGeneratePlDdovPdf = defaultExport;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the summary pl report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.DDOV,
    };

    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [123, 456], doneProblems: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await handleGeneratePlDdovPdf(context);

    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.DDOV);
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(4);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should resolve problems ID and not generate reports', async () => {
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
        getMessages([{ id: 123 }, { id: 456 }]),
      ),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({
        pdfIds: [],
        doneProblems: [
          { id: 123, newDate: '2020-01-02T00:00:00.000Z' },
          { id: 456, newDate: '2020-01-02T00:00:00.000Z' },
        ],
      }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await handleGeneratePlDdovPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [123],
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: '2020-01-02T00:00:00.000Z',
    });
    expect(spy.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [456],
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: '2020-01-02T00:00:00.000Z',
    });
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.DDOV);
    expect(spy.generatePlPdf).toHaveBeenCalledTimes(0);
    expect(spy.loggerInfo).toBeCalledTimes(3);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should not call api if no problem is in the queue', async () => {
    const spy = {
      getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue([]),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [], doneProblems: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    };

    await handleGeneratePlDdovPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, []);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.DDOV);
    expect(spy.loggerInfo).toBeCalledTimes(2);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should complete only success messages and retry error ones', async () => {
    // when
    const messages = getMessages([{ id: 111 }, { id: 112 }, { id: 112 }, { id: 113 }, { id: 114 }, { id: 115 }]);
    messageLifecycleHandlerMock.getMessages.mockResolvedValue(messages);

    jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({
      pdfIds: [114, 115],
      doneProblems: [
        { id: 111, newDate: '' },
        { id: 112, newDate: '' },
        { id: 113, newDate: '' },
      ],
    });

    const testError = new Error('test');

    jest.spyOn(apiClient, 'patchProblemStatus').mockImplementation((payload) => {
      if (payload.problemIds[0] === 112) {
        return Promise.reject(testError);
      }

      return Promise.resolve([] as IProblemLogDTO[]);
    });

    jest.spyOn(PlPdfService, 'generatePdf').mockImplementation(() => {
      return Promise.reject(testError);
    });

    jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true);
    jest.spyOn(context.log, 'info');

    await handleGeneratePlDdovPdf(context);

    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenCalledTimes(4);
    expect(messageLifecycleHandlerMock.completeMessages).toHaveBeenCalledWith(true);
    expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalledWith(true);

    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(1, 'success', [{ body: { id: 111 } }]);
    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(2, 'error', [
      { body: { id: 112 } },
      { body: { id: 112 } },
    ]);
    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(3, 'success', [{ body: { id: 113 } }]);
    expect(messageLifecycleHandlerMock.appendMessages).toHaveBeenNthCalledWith(4, 'error', [
      { body: { id: 114 } },
      { body: { id: 115 } },
    ]);
  });
});
