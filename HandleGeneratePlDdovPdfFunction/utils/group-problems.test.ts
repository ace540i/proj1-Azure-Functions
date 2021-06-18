import { Context } from '@azure/functions';
import * as apiClient from '../../services/api-client';
import * as apiOrds from '../../services/api-ords';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum, ProblemTypesEnum, IProblemDetailsDataDTO } from '../../types';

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
      processNewItemsFromRepository: jest.spyOn(apiOrds, 'processNewItemsFromRepository'),
    };

    // Act
    const { pdfIds, doneProblems } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledTimes(0);
    expect(pdfIds).toEqual([]);
    expect(doneProblems).toEqual([]);
  });

  it('should add problem to pdfIds array if there are no other same acc# in the PLAC db', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '45acc',
      problemStatus: ProblemStatusEnum.RESEARCH,
      problemType: ProblemTypesEnum.DDOV,
    } as IProblemLogDTO;

    const problemDetails = { requisitionId: '123req', accessionNumber: '45acc' } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails]),
    };

    // Act
    const { pdfIds, doneProblems } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([123]);
    expect(doneProblems).toEqual([]);
  });

  it('should add problem to doneProblems array if multiple problems with same acc# have different collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.RESEARCH,
    } as IProblemLogDTO;

    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
    } as IProblemDetailsDataDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2018-09-11T14:12:27',
    } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails2, problemDetails1]),
    };

    // Act
    const { pdfIds, doneProblems } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([]);
    expect(doneProblems).toEqual([
      {
        id: 123,
        oldCollectionDateTime: problem123.collectionDateTime,
        newCollectionDateTime: problemDetails1.collectionDateTime,
      },
    ]);
  });
  it('should add problem to doneProblems array if multiple problems with same acc# have same collectionDateTime', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
      problemType: ProblemTypesEnum.DDOV,
      problemStatus: ProblemStatusEnum.RESEARCH,
    } as IProblemLogDTO;

    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
    } as IProblemDetailsDataDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      collectionDateTime: '2020-01-01T00:00:00',
    } as IProblemDetailsDataDTO;

    const spy = {
      getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      processNewItemsFromRepository: jest
        .spyOn(apiOrds, 'processNewItemsFromRepository')
        .mockResolvedValue([problemDetails2, problemDetails1]),
    };

    // Act
    const { pdfIds, doneProblems } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.processNewItemsFromRepository).toHaveBeenCalledWith(
      expect.objectContaining({
        queryParams: `{"requisition_id":"${problem123.requisitionId}","accession_number":"${problem123.accessionNumber}"}`,
      }),
    );
    expect(pdfIds).toEqual([123]);
    expect(doneProblems).toEqual([]);
  });
});
