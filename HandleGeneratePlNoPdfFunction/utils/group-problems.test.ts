import * as apiClient from '../../services/api-client';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';

describe('Method: groupProblemIds()', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should skip problem ids if problem statuses are are already in Update or Done status', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }, { id: 456 }];
    const problem123 = { id: 123, problemStatus: ProblemStatusEnum.UPDATE } as IProblemLogDTO;
    const problem456 = { id: 456, problemStatus: ProblemStatusEnum.DONE } as IProblemLogDTO;

    const spy = {
      getProblemById: jest
        .spyOn(apiClient, 'getProblemById')
        .mockResolvedValueOnce(problem123)
        .mockResolvedValueOnce(problem456),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems'),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.queryActiveProblems).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([]);
    expect(updateIds).toEqual([]);
  });

  it('should add problem to pdfIds array if there are no other same req# in the PLAC db', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, requisitionId: '123req', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems').mockResolvedValue([problem123]),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ requisitionId: problem123.requisitionId });
    expect(pdfIds).toEqual([123]);
    expect(updateIds).toEqual([]);
  });

  it('should add problems to updateIds array if multiple problems with same req# have orderTestCode != tnt and cs', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, requisitionId: '123req', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;
    const problem678 = {
      id: 678,
      requisitionId: '123req',
      orderTestCode: 'xx',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems').mockResolvedValue([problem123, problem678]),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ requisitionId: problem123.requisitionId });
    expect(pdfIds).toEqual([]);
    expect(updateIds).toEqual([123]);
  });

  it('should add problems to pdfIds array if multiple problems with same req# have orderTestCode = tnt or cs', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }, { id: 456 }];
    const problem123 = { id: 123, requisitionId: '123req', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;
    const problem678 = {
      id: 678,
      requisitionId: '123req',
      orderTestCode: 'tnt',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;
    const problem456 = { id: 456, requisitionId: '456req', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;
    const problem789 = {
      id: 789,
      requisitionId: '456req',
      orderTestCode: 'cs',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;

    const spy = {
      getProblemById: jest
        .spyOn(apiClient, 'getProblemById')
        .mockResolvedValueOnce(problem123)
        .mockResolvedValueOnce(problem456),
      queryActiveProblems: jest
        .spyOn(apiClient, 'queryActiveProblems')
        .mockResolvedValueOnce([problem123, problem678])
        .mockResolvedValueOnce([problem456, problem789]),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ requisitionId: problem123.requisitionId });
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ requisitionId: problem456.requisitionId });
    expect(pdfIds).toEqual([123, 456]);
    expect(updateIds).toEqual([]);
  });
});
