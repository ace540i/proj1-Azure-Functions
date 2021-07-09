import * as apiClient from '../../services/api-client';
import { IAlertDTO, ResultDataDTO } from '../../types';
import { getExistingAlert } from './entities';

describe('HandleCorrectedResult / utils / entities', () => {
  const mockApi = {
    searchExistingAlert: jest.spyOn(apiClient, 'searchExistingAlert').mockResolvedValue({} as IAlertDTO),
  };

  describe('Method: getExistingAlert()', () => {
    const rrItem = {
      requisitionId: 'REQ-111',
      accessionNumber: 'ACC-111',
      patientId: 'PAT-321',
      hlabNumber: 'FAC-987',
      orderTestCode: '404',
      testCategory: 'MICRO',
      resultTestCode: '125',
    } as ResultDataDTO;

    it('should call the API with expected parameters', async () => {
      // when
      await getExistingAlert(rrItem);

      // then
      expect(mockApi.searchExistingAlert).toHaveBeenCalledTimes(1);

      expect(mockApi.searchExistingAlert).toHaveBeenCalledWith(
        {
          requisitionId: 'REQ-111',
          accessionNumber: 'ACC-111',
          patientId: 'PAT-321',
          hlabFacilityNumber: 'FAC-987',
          orderTestCode: '404',
          orderMethod: 'micro',
        },
        '125',
      );
    });

    it('should return object if API returns an alert', async () => {
      // given

      mockApi.searchExistingAlert.mockReset().mockResolvedValue({
        id: 1,
      } as IAlertDTO);

      // when
      const output = await getExistingAlert(rrItem);

      // then
      expect(output).toEqual({
        id: 1,
      });
    });

    it('should return null if API returns null', async () => {
      // given

      mockApi.searchExistingAlert.mockReset().mockResolvedValue(null);

      // when
      const output = await getExistingAlert(rrItem);

      // then
      expect(output).toBeNull();
    });
  });
});
