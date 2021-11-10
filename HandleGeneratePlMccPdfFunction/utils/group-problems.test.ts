import { Context } from '@azure/functions';
import * as apiClient from '../../services/api-client';
import { groupProblemIds } from './group-problems';
import { IProblemDetailsDataDTO, IProblemLogDTO, ProblemStatusEnum } from '../../types';
import * as apiOrds from '../../services/api-ords';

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

  it('should not add problem to pdfIds array if problem status are in Update or Done status', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }, { id: 456 }];
    const problem123 = { id: 123, problemStatus: ProblemStatusEnum.DONE } as IProblemLogDTO;
    const problem456 = { id: 456, problemStatus: ProblemStatusEnum.UPDATE } as IProblemLogDTO;

    const spy = {
      getProblemById: jest
        .spyOn(apiClient, 'getProblemById')
        .mockResolvedValue(problem123)
        .mockResolvedValue(problem456),
      processNewItemsFromRepository: jest.spyOn(apiOrds, 'processNewItemsFromRepository'),
    };

    // Act
    const { pdfIds } = await groupProblemIds(context, queueMessages);

    // Assert
    expect(spy.getProblemById).toHaveBeenCalledWith(123);
    expect(spy.getProblemById).toHaveBeenCalledWith(456);
    expect(pdfIds).toEqual([]);
  });

  it('should add problem to pdfIds array if all missing codes are not found in ORDS problem list', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      problemStatus: ProblemStatusEnum.CALL,
      orderTestCode: '123',
      userComment: 'MCC Missing codes are 456,678,',
    } as IProblemLogDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      orderTestCode: '123',
    } as IProblemDetailsDataDTO;
    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '123req',
      orderTestCode: '678',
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
        queryParams: `{"requisition_id":"${problem123.requisitionId}"}`,
      }),
    );
    expect(pdfIds).toEqual([123]);
    expect(doneIds).toEqual([]);
  });

  it('should add problem to doneIds array if the missing codes are all found in ORDS problem list', async () => {
    // Arrange
    const queueMessages: { id: number }[] = [{ id: 123 }];
    const problem123 = {
      id: 123,
      requisitionId: '123req',
      problemStatus: ProblemStatusEnum.CALL,
      orderTestCode: '123',
      userComment: 'MCC Missing codes are 456,678,',
    } as IProblemLogDTO;
    const problemDetails1 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      orderTestCode: '456',
    } as IProblemDetailsDataDTO;
    const problemDetails2 = {
      requisitionId: '123req',
      accessionNumber: '45acc',
      orderTestCode: '678',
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
        queryParams: `{"requisition_id":"${problem123.requisitionId}"}`,
      }),
    );
    expect(pdfIds).toEqual([]);
    expect(doneIds).toEqual([123]);
  });
});
