import { IAlertDTO, ResultDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';

export const getExistingAlert = async (resultItem: ResultDataDTO): Promise<IAlertDTO> => {
  const orderMethod = resultItem.orderMethod.toLowerCase();

  let alert: IAlertDTO | null;

  const alertIdentifiers = {
    requisitionId: resultItem.requisitionId,
    accessionNumber: resultItem.accessionNo,
    patientId: resultItem.patientId,
    hlabFacilityNumber: resultItem.receivingFacility1,
    orderTestCode: resultItem.compoundTestCode,
  };

  if (orderMethod === 'micro') {
    alert = await apiClient.getExistingAlert(alertIdentifiers);
  } else {
    alert = await apiClient.getExistingAlertForResultCode(alertIdentifiers, resultItem.testCode);
  }

  return alert;
};
