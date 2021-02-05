import { IAlertDTO, ResultDataDTO } from '../../types';
import { getAlertByIdentifiers } from '../../services/api-client';

export const getExistingAlert = async (resultItem: ResultDataDTO): Promise<IAlertDTO> => {
  const alert = await getAlertByIdentifiers({
    requisitionId: resultItem.requisitionId,
    accessionNumber: resultItem.accessionNo,
    patientId: resultItem.patientId,
    hlabFacilityNumber: resultItem.receivingFacility1,
    orderTestCode: resultItem.compoundTestCode,
  });

  return alert;
};
