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
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.queryActiveProblems).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([]);
    expect(doneIds).toEqual([]);
  });

  it('should add problem to pdfIds if problem acc# has prefix from prefix list', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const prefixList = ['54', '24', '17', '27', '37', '57', '67', '77', '64'];
    const problem123 = { id: 123 } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById'),
      queryActiveProblems: jest.spyOn(apiClient, 'queryActiveProblems'),
    };

    for (const prefix of prefixList) {
      // Act
      spy.getProblemById.mockResolvedValue({ ...problem123, accessionNumber: `${prefix}test` });
      const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

      // Assert
      expect(spy.getProblemById).toHaveBeenCalledWith(123);
      expect(spy.queryActiveProblems).toHaveBeenCalledTimes(0);
      expect(pdfIds).toEqual([123]);
      expect(doneIds).toEqual([]);
    }
  });

  it('should add problem to pdfIds array if there are no other same acc# in the PLAC db', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, accessionNumber: 'XXacc' } as IProblemLogDTO;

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

  it('should add problems to doneIds array if multiple problems with same acc# have orderTestCode != tnt and cs', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = { id: 123, accessionNumber: 'XXacc' } as IProblemLogDTO;
    const problem678 = { id: 678, accessionNumber: 'XXacc', orderTestCode: 'xx' } as IProblemLogDTO;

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

  it('should add problems to pdfIds array if multiple problems with same acc# have orderTestCode = tnt or cs', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }, { id: 456 }];
    const problem123 = { id: 123, accessionNumber: 'XXacc1' } as IProblemLogDTO;
    const problem678 = { id: 678, accessionNumber: 'XXacc1', orderTestCode: 'tnt' } as IProblemLogDTO;
    const problem456 = { id: 456, accessionNumber: 'XXacc2' } as IProblemLogDTO;
    const problem789 = { id: 789, accessionNumber: 'XXacc2', orderTestCode: 'cs' } as IProblemLogDTO;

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
    const { pdfIds, doneIds } = await groupProblemIds(queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ accessionNumber: problem123.accessionNumber });
    expect(spy.queryActiveProblems).toHaveBeenCalledWith({ accessionNumber: problem456.accessionNumber });
    expect(pdfIds).toEqual([123, 456]);
    expect(doneIds).toEqual([]);
  });
});
