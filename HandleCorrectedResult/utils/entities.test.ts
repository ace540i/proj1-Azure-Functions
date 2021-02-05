import * as apiClient from '../../services/api-client';
import { IAlertDTO, ResultDataDTO } from '../../types';
import { getExistingAlert } from './entities';

describe('HandleCorrectedResult / utils / entities', () => {
  const mockApi = {
    getAlertByIdentifiers: jest.spyOn(apiClient, 'getAlertByIdentifiers').mockResolvedValue({} as IAlertDTO),
  };

  describe('Method: getExistingAlert()', () => {
    const rrItem = {
      requisitionId: 'REQ-111',
      accessionNo: 'ACC-111',
      patientId: 'PAT-321',
      receivingFacility1: 'FAC-987',
      compoundTestCode: '404',
    } as ResultDataDTO;

    it('should call the API with expected parameters', async () => {
      // when
      await getExistingAlert(rrItem);

      // then
      expect(mockApi.getAlertByIdentifiers).toHaveBeenCalledTimes(1);

      expect(mockApi.getAlertByIdentifiers).toHaveBeenCalledWith({
        requisitionId: 'REQ-111',
        accessionNumber: 'ACC-111',
        patientId: 'PAT-321',
        hlabFacilityNumber: 'FAC-987',
        orderTestCode: '404',
      });
    });

    it('should return object if API returns an alert', async () => {
      // given

      mockApi.getAlertByIdentifiers.mockReset().mockResolvedValue({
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

      mockApi.getAlertByIdentifiers.mockReset().mockResolvedValue(null);

      // when
      const output = await getExistingAlert(rrItem);

      // then
      expect(output).toBeNull();
    });
  });
});
