import * as apiClient from '../../services/api-client';
import { IAlertDTO, ResultDataDTO } from '../../types';
import { getExistingAlert } from './entities';

describe('HandleCorrectedResult / utils / entities', () => {
  const mockApi = {
    getExistingAlert: jest.spyOn(apiClient, 'getExistingAlert').mockResolvedValue({} as IAlertDTO),
    getExistingAlertForResultCode: jest
      .spyOn(apiClient, 'getExistingAlertForResultCode')
      .mockResolvedValue({} as IAlertDTO),
  };

  describe('Method: getExistingAlert()', () => {
    const rrItem = {
      requisitionId: 'REQ-111',
      accessionNumber: 'ACC-111',
      patientId: 'PAT-321',
      hlabNumber: 'FAC-987',
      orderTestCode: '404',
      testCategory: 'MICRO',
    } as ResultDataDTO;

    it('should call the API with expected parameters - MICRO case', async () => {
      // when
      await getExistingAlert(rrItem);

      // then
      expect(mockApi.getExistingAlert).toHaveBeenCalledTimes(1);

      expect(mockApi.getExistingAlert).toHaveBeenCalledWith({
        requisitionId: 'REQ-111',
        accessionNumber: 'ACC-111',
        patientId: 'PAT-321',
        hlabFacilityNumber: 'FAC-987',
        orderTestCode: '404',
      });
    });

    it('should call the API with expected parameters - NON-MICRO case', async () => {
      // given

      const nonMicroItem = {
        ...rrItem,
        testCategory: 'HEMA',
        orderTestCode: '200',
        resultTestCode: '200C',
      } as ResultDataDTO;

      // when
      await getExistingAlert(nonMicroItem);

      // then
      expect(mockApi.getExistingAlertForResultCode).toHaveBeenCalledTimes(1);

      expect(mockApi.getExistingAlertForResultCode).toHaveBeenCalledWith(
        {
          requisitionId: 'REQ-111',
          accessionNumber: 'ACC-111',
          patientId: 'PAT-321',
          hlabFacilityNumber: 'FAC-987',
          orderTestCode: '200',
        },
        '200C',
      );
    });

    it('should return object if API returns an alert', async () => {
      // given

      mockApi.getExistingAlert.mockReset().mockResolvedValue({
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

      mockApi.getExistingAlert.mockReset().mockResolvedValue(null);

      // when
      const output = await getExistingAlert(rrItem);

      // then
      expect(output).toBeNull();
    });
  });
});
