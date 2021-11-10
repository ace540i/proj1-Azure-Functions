import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as api from '../services/api-client';
const serviceBusBufferInstance = {
  sendToServiceBusTopic: jest.fn(),
  sendBatchToServiceBusTopic: jest.fn(),
  execute: jest.fn(),
};
// eslint-disable-next-line import/first
import handleRightFaxJobStatus from './index';
jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});

process.env.RIGHT_FAX_FAILED_TOPIC = 'failed-jobs-topic';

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
      const spyGetRightFaxJobs = jest.spyOn(api, 'getActiveRightFaxJobs').mockResolvedValue([]);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
    });

    it("Should display warning if the job on PLAC API haven't got jobIdentifier", async () => {
      const spyGetRightFaxJobs = jest.spyOn(api, 'getActiveRightFaxJobs').mockResolvedValue([{}] as any);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');
      const spyLoggerWarn = jest.spyOn(context.log, 'warn');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyLoggerWarn).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(3);
    });

    it('Should display warning if the job was not found on RightFax API', async () => {
      const spyGetRightFaxJobs = jest
        .spyOn(api, 'getActiveRightFaxJobs')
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
        .spyOn(api, 'getActiveRightFaxJobs')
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
        .spyOn(api, 'getActiveRightFaxJobs')
        .mockResolvedValue([{ id: 'testId', jobIdentifier: 'test', status: 'none' }] as any);
      const spyGetRightFaxStatus = jest
        .spyOn(api, 'getRightFaxStatus')
        .mockResolvedValue({ Items: [{ Condition: 'error' }] } as any);
      const spyUpdateRightFaxJobStatus = jest.spyOn(api, 'updateRightFaxJobStatus').mockResolvedValue({} as any);
      const spyLoggerInfo = jest.spyOn(context.log, 'info');

      await handleRightFaxJobStatus(context);

      expect(spyGetRightFaxJobs).toBeCalledTimes(1);
      expect(spyGetRightFaxStatus).toBeCalledTimes(1);
      expect(spyLoggerInfo).toBeCalledTimes(4);
      expect(spyUpdateRightFaxJobStatus).toBeCalledWith('testId', { status: 'error' });
    });

    it('should send to service bus if job has failed', async () => {
      // given
      jest.spyOn(api, 'getActiveRightFaxJobs').mockResolvedValue([
        {
          id: 'testId',
          jobIdentifier: 'test',
          status: 'none',
          jobType: 1,
          fileName: 'abc.pdf',
          destination: '127.0.0.1',
        },
      ] as any);
      jest.spyOn(api, 'getRightFaxStatus').mockResolvedValue({ Items: [{ Condition: 'Failed' }] } as any);
      jest.spyOn(api, 'updateRightFaxJobStatus').mockResolvedValue({} as any);
      jest.spyOn(context.log, 'info');
      jest.spyOn(context, 'log');

      serviceBusBufferInstance.sendToServiceBusTopic.mockReset();
      serviceBusBufferInstance.execute.mockReset();

      // when
      await handleRightFaxJobStatus(context);

      // then
      expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledWith('failed-jobs-topic', {
        destination: '127.0.0.1',
        jobType: 1,
        content: 'abc.pdf',
      });
      expect(serviceBusBufferInstance.execute).toHaveBeenCalledTimes(1);
    });
  });
});
