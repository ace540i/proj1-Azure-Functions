import { IAlertDTO, ResultDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';

export const getExistingAlert = async (resultItem: ResultDataDTO): Promise<IAlertDTO> => {
  const orderMethod = resultItem.testCategory.toLowerCase();

  let alert: IAlertDTO | null;

  const alertIdentifiers = {
    requisitionId: resultItem.requisitionId,
    accessionNumber: resultItem.accessionNumber,
    patientId: resultItem.patientId,
    hlabFacilityNumber: resultItem.hlabNumber,
    orderTestCode: resultItem.orderTestCode,
  };

  if (orderMethod === 'micro') {
    alert = await apiClient.getExistingAlert(alertIdentifiers);
  } else {
    alert = await apiClient.getExistingAlertForResultCode(alertIdentifiers, resultItem.resultTestCode);
  }

  return alert;
};
