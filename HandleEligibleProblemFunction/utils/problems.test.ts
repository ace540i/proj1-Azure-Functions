import { ICreateProblemLogDTO, IProblemLogDTO } from '../../types';
import * as apiClient from '../../services/api-client';
import { createOrUpdateProblem } from './problems';

describe('Handle Eligible Problem / Utils / Problems', () => {
  const spyApi = {
    createProblem: jest.spyOn(apiClient, 'createProblem').mockResolvedValue({} as IProblemLogDTO),
    getExistingProblem: jest.spyOn(apiClient, 'getExistingProblem').mockResolvedValue(null),
    updateProblem: jest.spyOn(apiClient, 'updateProblem'),
  };

  describe('Method: createOrUpdateAlert()', () => {
    let fakeProblem: ICreateProblemLogDTO = {} as ICreateProblemLogDTO;

    beforeEach(() => {
      fakeProblem = {
        requisitionId: 'REQ-111',
        accessionNumber: 'ACC-222',
        orderTestCode: '200',
        problemType: 1,
      } as ICreateProblemLogDTO;
    });

    it('should CREATE problem if no existing problem found', async () => {
      // given
      spyApi.createProblem.mockReset();
      spyApi.updateProblem.mockReset();
      spyApi.getExistingProblem.mockReset().mockResolvedValue(null);

      // when
      await createOrUpdateProblem(fakeProblem);

      // then
      expect(spyApi.createProblem).toHaveBeenCalledTimes(1);
      expect(spyApi.createProblem).toHaveBeenCalledWith(expect.objectContaining({ ...fakeProblem }));
      expect(spyApi.updateProblem).not.toHaveBeenCalled();
    });

    it('should UPDATE problem if existing problem found', async () => {
      // given
      spyApi.createProblem.mockReset();
      spyApi.updateProblem.mockReset();
      spyApi.getExistingProblem.mockReset().mockResolvedValue({ id: 123 } as IProblemLogDTO);

      // when
      await createOrUpdateProblem(fakeProblem);

      // then
      expect(spyApi.updateProblem).toHaveBeenCalledTimes(1);
      expect(spyApi.updateProblem).toHaveBeenCalledWith(123, expect.objectContaining({ ...fakeProblem }));
      expect(spyApi.createProblem).not.toHaveBeenCalled();
    });
  });
});
