import { Context } from '@azure/functions';
import moment from 'moment-timezone';
import * as apiClient from '../services/api-client';
import { ILockedProblemsDTO } from '../types';
import lockedProblemsCleanUp from './index';

describe('Function: Problem Log Import', () => {
  const expiredLockedProblem: ILockedProblemsDTO = {
    id: 0,
    problemId: 1,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(6, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const activeLockedProblem: ILockedProblemsDTO = {
    id: 1,
    problemId: 1,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(2, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  jest.mock('process');

  const spyApi = {
    fetchAllLockedProblems: jest.spyOn(apiClient, 'fetchAllLockedProblems'),
    batchRemoveLockedProblems: jest.spyOn(apiClient, 'batchRemoveLockedProblems'),
  };

  beforeEach(() => {
    spyApi.fetchAllLockedProblems.mockReset();
    spyApi.batchRemoveLockedProblems.mockReset();
  });

  describe('If locked problem is still active', () => {
    it('should not delete any locked problems', async () => {
      // given
      spyApi.fetchAllLockedProblems.mockResolvedValue([activeLockedProblem]);
      spyApi.batchRemoveLockedProblems.mockResolvedValue({ status: 'deleted' });

      const payload = {
        input: '9/10/2020',
      };

      // when
      await lockedProblemsCleanUp(context, payload);

      // then
      expect(spyApi.fetchAllLockedProblems).toHaveBeenCalledTimes(1);
      expect(spyApi.batchRemoveLockedProblems).toHaveBeenCalledTimes(0);
    });
  });

  describe('If locked problem is expired', () => {
    it('should delete any expired locked problem', async () => {
      // given
      spyApi.fetchAllLockedProblems.mockResolvedValue([expiredLockedProblem, activeLockedProblem]);
      spyApi.batchRemoveLockedProblems.mockResolvedValue({ status: 'deleted' });

      const payload = {
        input: '9/10/2020',
      };

      // when
      await lockedProblemsCleanUp(context, payload);

      // then
      expect(spyApi.fetchAllLockedProblems).toHaveBeenCalledTimes(1);
      expect(spyApi.batchRemoveLockedProblems).toHaveBeenCalledTimes(1);
      expect(spyApi.batchRemoveLockedProblems).toHaveBeenCalledWith([1]);
    });
  });
});
