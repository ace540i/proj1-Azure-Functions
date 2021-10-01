import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import PlPdfService from '../services/PlPdfService';
import { getMessages } from '../test-data/utils/service-bus';
import { ICreatePlPdf, ProblemReportEnum } from '../types';
import * as serviceBus from '../utils/service-bus/serviceBus';
import generatePlMpdPdf from './index';
import * as groupProblems from './utils/group-problems';

describe('Function: Handle Generate PL MPD PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with problems ID for create the pl mpd report', async () => {
    const pdf: ICreatePlPdf = {
      ids: [123, 456],
      type: ProblemReportEnum.MPD,
    };

    process.env.PL_REPORT_MPD_QUEUE = 'test';

    const spy = {
      getLatestQueueMessages: jest
        .spyOn(serviceBus, 'getLatestQueueMessages')
        .mockResolvedValue(getMessages([{ id: 123 }, { id: 456 }])),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [123, 456] }),
      generatePlPdf: jest.spyOn(apiClient, 'generatePlPdf').mockResolvedValue(true),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      completeMessage: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlMpdPdf(context);

    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [123, 456], 'test', ProblemReportEnum.MPD);
    expect(spy.groupProblemIds).toHaveBeenCalledWith([{ id: 123 }, { id: 456 }]);
    expect(spy.getLatestQueueMessages).toHaveBeenCalled();
    expect(spy.generatePlPdf).toHaveBeenCalledWith(pdf);
    expect(spy.loggerInfo).toBeCalledTimes(3);
    expect(spy.completeMessage).toHaveBeenCalled();
  });

  it('should not call api if no problem is in the queue', async () => {
    process.env.PL_REPORT_MPD_QUEUE = 'test';

    const spy = {
      getLatestQueueMessages: jest.spyOn(serviceBus, 'getLatestQueueMessages').mockResolvedValue([]),
      groupProblemIds: jest.spyOn(groupProblems, 'groupProblemIds').mockResolvedValue({ pdfIds: [] }),
      PlPdfService: jest.spyOn(PlPdfService, 'generatePdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
      loggerWarn: jest.spyOn(context.log, 'warn'),
      completeMessage: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    };

    await generatePlMpdPdf(context);

    expect(spy.getLatestQueueMessages).toHaveBeenCalled();
    expect(spy.PlPdfService).toHaveBeenCalledWith(context, [], 'test', ProblemReportEnum.MPD);
    expect(spy.groupProblemIds).toHaveBeenCalledWith([]);
    expect(spy.loggerInfo).toBeCalledTimes(1);
    expect(spy.loggerWarn).toBeCalledTimes(1);
    expect(spy.completeMessage).toHaveBeenCalled();
  });
});
