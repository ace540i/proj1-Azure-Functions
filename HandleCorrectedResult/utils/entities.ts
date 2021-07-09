import { IAlertDTO, ResultDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';

export const getExistingAlert = async (resultItem: ResultDataDTO): Promise<IAlertDTO> => {
  const alertIdentifiers = {
    requisitionId: resultItem.requisitionId,
    accessionNumber: resultItem.accessionNumber,
    patientId: resultItem.patientId,
    hlabFacilityNumber: resultItem.hlabNumber,
    orderTestCode: resultItem.orderTestCode,
    orderMethod: resultItem.testCategory.toLowerCase(),
  };

  return await apiClient.searchExistingAlert(alertIdentifiers, resultItem.resultTestCode);
};
