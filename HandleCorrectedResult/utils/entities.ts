import { IAlertDTO, ResultDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';
import { getAlertUniqueKey } from '../../utils/alerts';

export const getExistingAlert = async (resultItem: ResultDataDTO): Promise<IAlertDTO> => {
  const key = getAlertUniqueKey(resultItem);

  return await apiClient.searchExistingAlert(key);
};
