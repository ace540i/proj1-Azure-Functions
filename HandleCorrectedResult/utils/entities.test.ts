import * as apiClient from '../../services/api-client';
import { IAlertDTO, ResultDataDTO } from '../../types';
import * as alertUtils from '../../utils/alerts';
import { getExistingAlert } from './entities';

describe('HandleCorrectedResult / utils / entities', () => {
  const mockApi = {
    searchExistingAlert: jest.spyOn(apiClient, 'searchExistingAlert').mockResolvedValue({} as IAlertDTO),
  };
  const getAlertUniqueKeySpy = jest.spyOn(alertUtils, 'getAlertUniqueKey');

  describe('Method: getExistingAlert()', () => {
    const rrItem = ({
      key: '1',
      requisitionId: 'REQ-111',
      accessionNumber: 'ACC-111',
      patientId: 'PAT-321',
      hlabNumber: 'FAC-987',
      orderTestCode: '404',
      testCategory: 'MICRO',
      resultTestCode: '125',
    } as unknown) as ResultDataDTO;

    it('should call the API with expected parameters', async () => {
      // given
      getAlertUniqueKeySpy.mockReturnValue('1');

      // when
      await getExistingAlert(rrItem);
      // then
      expect(mockApi.searchExistingAlert).toHaveBeenCalledTimes(1);

      expect(mockApi.searchExistingAlert).toHaveBeenCalledWith('1');
    });

    it('should return object if API returns an alert', async () => {
      // given
      getAlertUniqueKeySpy.mockReset();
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
      getAlertUniqueKeySpy.mockReset();

      // when
      const output = await getExistingAlert(rrItem);

      // then
      expect(output).toBeNull();
    });
  });
});
