import { ResultDataDTO } from '../../types';
import { getAlertByIdentifiers } from '../../services/api-client';

export const hasExistingAlert = async (resultItem: ResultDataDTO): Promise<boolean> => {
  const alert = await getAlertByIdentifiers({
    requisitionId: resultItem.requisitionId,
    accessionNumber: resultItem.accessionNo,
    patientId: resultItem.patientId,
    hlabFacilityNumber: resultItem.receivingFacility1,
    orderTestCode: resultItem.compoundTestCode,
  });

  return !!alert;
};
