import { Context } from '@azure/functions';
import * as apiClient from '../../services/api-client';
import * as apiOrds from '../../services/api-ords';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum, IProblemDetailsDataDTO } from '../../types';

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

  it('should skip problem ids if problem statuses are are already in Update or Done status', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }, { id: 456 }, { id: 789 }];
    const problem123 = { id: 123, problemStatus: ProblemStatusEnum.UPDATE } as IProblemLogDTO;
    const problem456 = { id: 456, problemStatus: ProblemStatusEnum.DONE } as IProblemLogDTO;
    const problem789 = { id: 789, problemStatus: ProblemStatusEnum.CALL } as IProblemLogDTO;

    const spy = {
      getProblemById: jest
        .spyOn(apiClient, 'getProblemById')
        .mockResolvedValueOnce(problem123)
        .mockResolvedValueOnce(problem456)
        .mockResolvedValueOnce(problem789),
      processNewItemsFromRepository: jest.spyOn(apiOrds, 'processNewItemsFromRepository'),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.getProblemById).toHaveBeenCalledWith(789);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([]);
    expect(updateIds).toEqual([]);
  });

  it('should add problem to pdfIds array if there are no other same acc# in the PLAC db', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '123acc',
      problemStatus: ProblemStatusEnum.WAIT,
    } as IProblemLogDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest.spyOn(apiOrds, 'processNewItemsFromRepository').mockResolvedValue([]),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([123]);
    expect(updateIds).toEqual([]);
  });

  it('should add problems to updateIds array if multiple problems with same acc# have orderTestCode != tnt and cs', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '123acc',
      problemStatus: ProblemStatusEnum.WAIT,
    } as IProblemLogDTO;
    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '123acc',
      orderTestCode: 'xx',
    } as IProblemDetailsDataDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '123acc',
      orderTestCode: 'xx',
    } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails1, problemDetails2]),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([]);
    expect(updateIds).toEqual([123]);
  });

  it('should add problems to pdfIds array if multiple problems with same acc# have orderTestCode = tnt or cs', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }, { id: 456 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '123acc',
      problemStatus: ProblemStatusEnum.WAIT,
    } as IProblemLogDTO;

    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '123acc',
      orderTestCode: 'tnt',
    } as IProblemDetailsDataDTO;
    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '123acc',
      orderTestCode: 'tnt',
    } as IProblemDetailsDataDTO;

    const problem456 = {
      id: 456,
      requisitionId: '456req',
      accessionNumber: '456acc',
      problemStatus: ProblemStatusEnum.WAIT,
    } as IProblemLogDTO;

    const problemDetails3 = {
      requisitionId: '456req',
      accessionNumber: '456acc',
      orderTestCode: 'cs',
    } as IProblemDetailsDataDTO;
    const problemDetails4 = {
      requisitionId: '456req',
      accessionNumber: '456acc',
      orderTestCode: 'cs',
    } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest
        .spyOn(apiClient, 'getProblemById')
        .mockResolvedValueOnce(problem123)
        .mockResolvedValueOnce(problem456),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValueOnce([problemDetails1, problemDetails2])
        .mockResolvedValueOnce([problemDetails3, problemDetails4]),
    };

    // Act
    const { pdfIds, updateIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem456.requisitionId}","accession_number":"${problem456.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([123, 456]);
    expect(updateIds).toEqual([]);
  });
});
