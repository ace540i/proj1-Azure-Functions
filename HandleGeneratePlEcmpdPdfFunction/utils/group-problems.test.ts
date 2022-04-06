import { Context } from '@azure/functions';
import * as apiClient from '../../services/api-client';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';

describe('Method: groupProblemIds()', () => {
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

  it('should add problem to pdfIds array if problem status are not in Update or Done status', async () => {
    const queueMessages: number[] = [123];
    const hlabNum1 = 'A10100';
    const problem123 = {
      id: 123,
      problemStatus: ProblemStatusEnum.WAIT,
      hlabFacilityNumber: 'A10100',
    } as IProblemLogDTO;

    const facilitiesAndIdsMaps = new Map<string, number[]>();
    facilitiesAndIdsMaps.set(hlabNum1, [123]);

    const expected = {
      facilitiesAndIdsMaps,
      errorIds: [],
    };

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
    };

    // Act
    const actual = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(actual).toEqual(expected);
  });
});
