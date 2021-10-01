import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';
import generatePlNctpPdf from './index';
import * as groupProblems from './utils/group-problems';

describe('Function: Handle Generate PL NCTP PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the pl nctp report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.NCTP,
    };

    process.env.PL_REPORT_NCTP_QUEUE = 'test';

    const spy = {
      getLatestQueueMessages: jest
        .spyOn(serviceBus, 'getLatestQueueMessages')
        .mockResolvedValue(getMessages([{ id: 123 }, { id: 456 }])),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [123, 456], doneIds: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessage: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlNctpPdf(context);

    expect(spy.getLatestQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.NCTP);
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
    expect(spy.completeMessage).toHaveBeenCalled();
  });

  it('should resolve problems ID and not generate reports', async () => {
    process.env.PL_REPORT_NCTP_QUEUE = 'test';

    const spy = {
      getLatestQueueMessages: jest
        .spyOn(serviceBus, 'getLatestQueueMessages')
        .mockResolvedValue(getMessages([{ id: 123 }, { id: 456 }])),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [], doneIds: [123, 456] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessage: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlNctpPdf(context);

    expect(spy.getLatestQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [123, 456],
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'NCTP SysResolved as Entered in Hlab',
    });
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.NCTP);
    expect(spy.generatePlPdf).toHaveBeenCalledTimes(0);
    expect(spy.loggerInfo).toBeCalledTimes(2);
    expect(spy.completeMessage).toHaveBeenCalled();
  });

  it('should not call api if no problem is in the queue', async () => {
    process.env.PL_REPORT_NCTP_QUEUE = 'test';

    const spy = {
      getLatestQueueMessages: jest.spyOn(serviceBus, 'getLatestQueueMessages').mockResolvedValue([]),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [], doneIds: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessage: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlNctpPdf(context);

    expect(spy.getLatestQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, []);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.NCTP);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessage).toHaveBeenCalled();
  });
});
