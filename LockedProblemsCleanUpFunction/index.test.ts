import { Context } from '@azure/functions';
import moment from 'moment-timezone';
import * as apiClient from '../services/api-client';
import { ILockedProblemsDTO } from '../types';
import lockedProblemsCleanUp from './index';

describe('Function: Problem Log Import', () => {
  const expiredLockedFacility: ILockedProblemsDTO = {
    id: 0,
    problemId: 0,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(6, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const expiredLockedFacility2: ILockedProblemsDTO = {
    id: 1,
    problemId: 1,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(10, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const activeLockedFacility: ILockedProblemsDTO = {
    id: 2,
    problemId: 2,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(2, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const activeLockedFacility2: ILockedProblemsDTO = {
    id: 3,
    problemId: 3,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(4, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  jest.mock('process');

  const spyApi = {
    fetchAllLockedProblems: jest.spyOn(apiClient, 'fetchAllLockedProblems'),
    removeLockedProblemById: jest.spyOn(apiClient, 'removeLockedProblemById'),
  };

  beforeEach(() => {
    spyApi.fetchAllLockedProblems.mockReset();
    spyApi.removeLockedProblemById.mockReset();
  });

  describe('If locked problem is expired', () => {
    it('should delete any expired locked problem', async () => {
      // given
      spyApi.fetchAllLockedProblems.mockResolvedValue([
        expiredLockedFacility,
        expiredLockedFacility2,
        activeLockedFacility,
        activeLockedFacility2,
      ]);
      spyApi.removeLockedProblemById.mockResolvedValue({ status: 'deleted' });

      const payload = {
        input: '9/10/2020',
      };

      // when
      await lockedProblemsCleanUp(context, payload);

      // then
      expect(spyApi.fetchAllLockedProblems).toHaveBeenCalledTimes(1);
      expect(spyApi.removeLockedProblemById).toHaveBeenCalledTimes(2);
      expect(spyApi.removeLockedProblemById).toHaveBeenCalledWith(0);
      expect(spyApi.removeLockedProblemById).toHaveBeenCalledWith(1);
    });
  });
});
