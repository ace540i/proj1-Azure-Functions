import { Context } from '@azure/functions';
import moment from 'moment-timezone';
import AutofaxProblemsToClose from './index';
import * as apiClient from '../services/api-client';
import { ProblemStatusEnum, IProblemLogDTO, ProblemTypesEnum } from '../types';

describe('Function: Autofax Problem Send to Done', () => {
  const DATE_FORMAT = 'YYYY-MM-DD HH:mm:ss Z';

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
    queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems'),
    patchProblemStatus: jest.spyOn(apiClient, 'patchProblemStatus'),
  };

  beforeEach(() => {
    spyApi.queryActiveProblems.mockReset();
    spyApi.patchProblemStatus.mockReset();
  });

  it('should not move any problems to done', async () => {
    // given
    const noneEligibleProblem = {
      problemStatus: ProblemStatusEnum.DONE,
      id: 1,
      timeCreated: '2020-01-01 21:35:00 +00:00',
    } as IProblemLogDTO;

    spyApi.queryActiveProblems.mockResolvedValue([noneEligibleProblem]);

    const payload = {
      input: '9/10/2020',
    };

    // when
    await AutofaxProblemsToClose(context, payload);

    // then
    expect(spyApi.queryActiveProblems).toHaveBeenCalledTimes(2);
    expect(spyApi.queryActiveProblems).toHaveBeenCalledWith({ problemType: ProblemTypesEnum.ECMPD });
    expect(spyApi.queryActiveProblems).toHaveBeenCalledWith({ problemType: ProblemTypesEnum.MCC });
    expect(spyApi.patchProblemStatus).toHaveBeenCalledTimes(0);
  });

  it('should only update problems with problem time creation > 5 days', async () => {
    // given
    const noneEligibleProblem = {
      problemType: ProblemTypesEnum.ECMPD,
      problemStatus: ProblemStatusEnum.DONE,
      id: 1,
      timeCreated: moment.utc().subtract(10, 'days').format(DATE_FORMAT),
    } as IProblemLogDTO;

    const expiredProblem1 = {
      problemType: ProblemTypesEnum.ECMPD,
      problemStatus: ProblemStatusEnum.WAIT,
      id: 2,
      timeCreated: moment.utc().subtract(6, 'days').format(DATE_FORMAT),
    } as IProblemLogDTO;

    const expiredProblem2 = {
      problemType: ProblemTypesEnum.ECMPD,
      problemStatus: ProblemStatusEnum.WAIT,
      id: 3,
      timeCreated: moment.utc().subtract(10, 'days').format(DATE_FORMAT),
    } as IProblemLogDTO;

    const eligibleProblem1 = {
      problemType: ProblemTypesEnum.MCC,
      problemStatus: ProblemStatusEnum.CALL,
      id: 4,
      timeCreated: moment.utc().subtract(2, 'days').format(DATE_FORMAT),
    } as IProblemLogDTO;

    const eligibleProblem2 = {
      problemType: ProblemTypesEnum.MCC,
      problemStatus: ProblemStatusEnum.CALL,
      id: 5,
      timeCreated: moment.utc().subtract(4, 'days').format(DATE_FORMAT),
    } as IProblemLogDTO;

    const ecmpdProblems: IProblemLogDTO[] = [noneEligibleProblem, expiredProblem1, expiredProblem2];
    const mccProblems: IProblemLogDTO[] = [eligibleProblem1, eligibleProblem2];

    spyApi.queryActiveProblems.mockResolvedValueOnce(ecmpdProblems).mockResolvedValueOnce(mccProblems);
    spyApi.patchProblemStatus.mockResolvedValue([expiredProblem1, expiredProblem2]);

    const payload = {
      input: '9/10/2020',
    };

    // when
    await AutofaxProblemsToClose(context, payload);

    // then
    expect(spyApi.queryActiveProblems).toHaveBeenCalledTimes(2);
    expect(spyApi.queryActiveProblems).toHaveBeenCalledWith({ problemType: ProblemTypesEnum.ECMPD });
    expect(spyApi.queryActiveProblems).toHaveBeenCalledWith({ problemType: ProblemTypesEnum.MCC });
    expect(spyApi.patchProblemStatus).toHaveBeenCalledTimes(1);
    expect(spyApi.patchProblemStatus).toHaveBeenCalledWith({
      problemIds: [2, 3],
      problemStatus: 4,
      problemStatusReason: 11,
    });
  });
});
