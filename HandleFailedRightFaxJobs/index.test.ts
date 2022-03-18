import { Context } from '@azure/functions';
import * as api from '../services/api-client';
import handleFailedRightFaxJobs from './index';
import { IRightFaxJob } from '../types/RightFax';

describe('Function: Handle Failed Right Fax Jobs', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should not call email api if no pending right fax entries are found', async () => {
    // given
    const spyGetPendingRightFaxJobs = jest.spyOn(api, 'getPendingRightFaxJobs').mockResolvedValue([]);
    const spyEmailRightFaxJobs = jest.spyOn(api, 'emailRightFaxJobs');

    // when
    await handleFailedRightFaxJobs(context);

    // then
    expect(spyGetPendingRightFaxJobs).toHaveBeenCalledTimes(1);
    expect(spyEmailRightFaxJobs).toHaveBeenCalledTimes(0);
  });

  it('should call email api if pending right fax entries are found', async () => {
    // given
    const spyGetPendingRightFaxJobs = jest
      .spyOn(api, 'getPendingRightFaxJobs')
      .mockResolvedValue([
        { jobIdentifier: '123' } as IRightFaxJob,
        { jobIdentifier: '345' } as IRightFaxJob,
        { jobIdentifier: '456' } as IRightFaxJob,
      ]);
    const spyEmailRightFaxJobs = jest.spyOn(api, 'emailRightFaxJobs').mockResolvedValue({ status: 'success' });

    // when
    await handleFailedRightFaxJobs(context);

    // then
    expect(spyGetPendingRightFaxJobs).toHaveBeenCalledTimes(1);
    expect(spyEmailRightFaxJobs).toHaveBeenCalledTimes(1);
    expect(spyEmailRightFaxJobs).toHaveBeenCalledWith(['123', '345', '456']);
  });
});
