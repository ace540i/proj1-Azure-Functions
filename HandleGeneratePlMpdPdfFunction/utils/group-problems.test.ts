import * as apiClient from '../../services/api-client';
import { groupProblemIds } from './group-problems';
import { IProblemLogDTO, ProblemStatusEnum } from '../../types';

describe('Method: groupProblemIds()', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should add problem to pdfIds array if problem status are not in Update or Done status', async () => {
    for (const problemStatus of Object.values(ProblemStatusEnum)) {
      // Arrange
      const queueMessages: { id: number }[] = [{ id: 123 }];
      const problem123 = { id: 123, problemStatus } as IProblemLogDTO;
      const expected =
        problem123.problemStatus === ProblemStatusEnum.CALL ||
        problem123.problemStatus === ProblemStatusEnum.DONE ||
        problem123.problemStatus === ProblemStatusEnum.UPDATE
          ? []
          : [123];

      const spy = {
        getProblemById: jest.spyOn(apiClient, 'getProblemById').mockResolvedValue(problem123),
      };

      // Act
      const { pdfIds } = await groupProblemIds(queueMessages);

      // Assert
      expect(spy.getProblemById).toHaveBeenCalledWith(123);
      expect(pdfIds).toEqual(expected);
    }
  });
});
