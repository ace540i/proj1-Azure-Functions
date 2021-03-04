import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import handleRightFaxJobStatus from './index';
import * as api from '../services/api-client';

describe('handleRightFaxJobStatus function', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();
  context.log.error = jest.fn();

  describe('Update status for the RightFaxJob', () => {
    afterEach(() => {
      jest.clearAllMocks();
    });

    it('Should do nothing if no job on PLAC API was found', async () => {
      const spyGetRightFaxJobs = jest.spyOn(api, 'getRightFaxJobs').mockResolvedValue([]);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
    });

    it("Should display warning if the job on PLAC API haven't got jobIdentifier", async () => {
      const spyGetRightFaxJobs = jest.spyOn(api, 'getRightFaxJobs').mockResolvedValue([{}] as any);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');
      const spyLoggerWarn = jest.spyOn(context.log, 'warn');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyLoggerWarn).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
    });

    it('Should display warning if the job was not found on RightFax API', async () => {
      const spyGetRightFaxJobs = jest
        .spyOn(api, 'getRightFaxJobs')
        .mockResolvedValue([{ jobIdentifier: 'test' }] as any);
      const spyGetRightFaxStatus = jest.spyOn(api, 'getRightFaxStatus').mockResolvedValue({ Items: [] } as any);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');
      const spyLoggerWarn = jest.spyOn(context.log, 'warn');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyGetRightFaxStatus).toBeCalledTimes(1);
      expect(spyLoggerWarn).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
    });

    it('Should display warning if the status was not changed', async () => {
      const spyGetRightFaxJobs = jest
        .spyOn(api, 'getRightFaxJobs')
        .mockResolvedValue([{ jobIdentifier: 'test', status: 'none' }] as any);
      const spyGetRightFaxStatus = jest
        .spyOn(api, 'getRightFaxStatus')
        .mockResolvedValue({ Items: [{ Condition: 'none' }] } as any);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');
      const spyLoggerWarn = jest.spyOn(context.log, 'warn');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyGetRightFaxStatus).toBeCalledTimes(1);
      expect(spyLoggerWarn).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
    });

    it('Should update the job status on PLAC API if the status have been changed on RightFax API', async () => {
      const spyGetRightFaxJobs = jest
        .spyOn(api, 'getRightFaxJobs')
        .mockResolvedValue([{ id: 'testId', jobIdentifier: 'test', status: 'none' }] as any);
      const spyGetRightFaxStatus = jest
        .spyOn(api, 'getRightFaxStatus')
        .mockResolvedValue({ Items: [{ Condition: 'error' }] } as any);
      const spyUpdateRightFaxJobStatus = jest.spyOn(api, 'updateRightFaxJobStatus').mockResolvedValue({} as any);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');
      const spyLoggerLog = jest.spyOn(context, 'log');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyGetRightFaxStatus).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
      expect(spyLoggerLog).toBeCalledTimes(1);
      expect(spyUpdateRightFaxJobStatus).toBeCalledWith('testId', { status: 'error' });
    });
  });
});
