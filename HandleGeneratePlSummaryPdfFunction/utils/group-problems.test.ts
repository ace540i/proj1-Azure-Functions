import * as apiClient from '../../services/api-client';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum, ProblemTypesEnum } from '../../types';

describe('Method: groupProblemIds()', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should add problem to pdfIds if problem type is not DDOV', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, problemType: ProblemTypesEnum.EUAC } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems'),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.queryActiveProblems).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });

  it('should skip problem if problem statuses have a problem status other than Research', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.DONE,
    } as IProblemLogDTO;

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
    const problem123 = {
      id: 123,
      accessionNumber: '45acc',
      problemStatus: ProblemStatusEnum.RESEARCH,
      problemType: ProblemTypesEnum.DDOV,
    } as IProblemLogDTO;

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

  it('should add problem to doneIds array if multiple problems with same acc# have different collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.RESEARCH,
    } as IProblemLogDTO;
    const problem678 = {
      id: 678,
      accessionNumber: '45acc',
      collectionDateTime: '2018-09-11T14:12:27',
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.RESEARCH,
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
  it('should add problem to doneIds array if multiple problems with same acc# have same collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.RESEARCH,
    } as IProblemLogDTO;
    const problem678 = {
      id: 678,
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.RESEARCH,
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
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });
});
