import { Context } from '@azure/functions';
import * as apiClient from '../../services/api-client';
import * as apiOrds from '../../services/api-ords';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';
import { IProblemDetailsDataDTO } from '../../types/IProblemDetailsDataDTO';

describe('Method: groupProblemIds()', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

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
      processNewItemsFromRepository: jest.spyOn(apiOrds, 'processNewItemsFromRepository'),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([]);
    expect(doneIds).toEqual([]);
  });

  it('should add problem to pdfIds array if there are no other same acc# in the PLAC db', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '45acc',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;
    const problemDetails = { requisitionId: '123req', accessionNumber: '45acc' } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails]),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });

  it('should add problem to doneIds array if multiple problems with same acc# have a collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '45acc',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2018-09-11T14:12:27',
    } as IProblemDetailsDataDTO;
    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2018-09-11T14:12:27',
    } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails1, problemDetails2]),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([]);
    expect(doneIds).toEqual([123]);
  });

  it('should add problem to pdfIds array if multiple problems with same acc# have not a collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '45acc',
      problemStatus: ProblemStatusEnum.CALL,
    } as IProblemLogDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
    } as IProblemDetailsDataDTO;
    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
    } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails1, problemDetails2]),
    };

    // Act
    const { pdfIds, doneIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });
});
