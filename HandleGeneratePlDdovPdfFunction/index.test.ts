import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import handleGenerateSummaryPlPdf from './index';
import * as apiClient from '../services/api-client';
import * as groupProblems from './utils/group-problems';
import { ICreatePlPdf, ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import * as serviceBus from '../utils/serviceBus';
import PlPdfService from '../services/PlPdfService';

describe('Function: Handle Generate Summary PL PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the summary pl report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.DDOV,
    };

    process.env.PL_REPORT_DDOV_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([{ id: 123 }, { id: 456 }]),
      groupProblemIds: jest
        .spyOn(groupProblems, 'groupProblemIds')
        .mockResolvedValue({ pdfIds: [123, 456], doneProblems: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await handleGenerateSummaryPlPdf(context);

    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.DDOV);
    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
  });

  it('should resolve problems ID and not generate reports', async () => {
    process.env.PL_REPORT_DDOV_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([{ id: 123 }, { id: 456 }]),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({
        pdfIds: [],
        doneProblems: [
          { id: 123, newCollectionDateTime: '2020-01-02T00:00:00', oldCollectionDateTime: '2020-01-01T00:00:00' },
          { id: 456, newCollectionDateTime: '2020-01-02T00:00:00', oldCollectionDateTime: '2020-01-01T00:00:00' },
        ],
      }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await handleGenerateSummaryPlPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, [{ id: 123 }, { id: 456 }]);
    expect(spy.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [123],
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'DDOV DOS Changed oldDOS=2020-01-01 00:00:00 UTC, newDOS=2020-01-02 00:00:00 UTC',
    });
    expect(spy.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [456],
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'DDOV DOS Changed oldDOS=2020-01-01 00:00:00 UTC, newDOS=2020-01-02 00:00:00 UTC',
    });
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.DDOV);
    expect(spy.generatePlPdf).toHaveBeenCalledTimes(0);
    expect(spy.loggerInfo).toBeCalledTimes(2);
  });

  it('should not call api if no problem is in the queue', async () => {
    process.env.PL_REPORT_DDOV_QUEUE = 'test';

    const spy = {
      getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue([]),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [], doneProblems: [] }),
      patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus').mockResolvedValue([]),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
    };

    await handleGenerateSummaryPlPdf(context);

    expect(spy.getQueueMessages).toHaveBeenCalled();
    expect(spy.groupProblemIds).toHaveBeenCalledWith(context, []);
    expect(spy.patchProblemStatus).toHaveBeenCalledTimes(0);
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.DDOV);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
  });
});
