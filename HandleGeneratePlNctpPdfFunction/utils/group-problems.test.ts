import * as apiClient from '../../services/api-client';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';

describe('Method: groupProblemIds()', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should skip problem ids if problem statuses are are already in Update status', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, problemStatus: ProblemStatusEnum.UPDATE } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems'),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([]);
    expect(doneIds).toEqual([]);
  });

  it('should add problem to pdfIds array if there are no other same acc# in the PLAC db', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, accessionNumber: '45acc', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems').mockResolvedValue([problem123]),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ accessionNumber: problem123.accessionNumber });
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });

  it('should add problem to doneIds array if multiple problems with same acc# have a collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, accessionNumber: '45acc', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;
    const problem678 = {
      id: 678,
      accessionNumber: '45acc',
      collectionDateTime: '2018-09-11T14:12:27',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems').mockResolvedValue([problem123, problem678]),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ accessionNumber: problem123.accessionNumber });
    expect(pdfIds).toEqual([]);
    expect(doneIds).toEqual([123]);
  });

  it('should add problem to pdfIds array if multiple problems with same acc# have not a collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, accessionNumber: '45acc', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;
    const problem678 = { id: 678, accessionNumber: '45acc', problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems').mockResolvedValue([problem123, problem678]),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ accessionNumber: problem123.accessionNumber });
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });
});
