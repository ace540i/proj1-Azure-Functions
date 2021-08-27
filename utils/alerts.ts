import { ResultDataDTO } from '../types';

export const getAlertUniqueKey = (resultDataDTO: ResultDataDTO): string => {
  if (resultDataDTO?.testCategory.toLowerCase() === 'micro') {
    return `${resultDataDTO.requisitionId}_${resultDataDTO.patientId}_${resultDataDTO.accessionNumber}_${resultDataDTO.orderTestCode}_${resultDataDTO.testCategory}`;
  }
  return resultDataDTO.alertCallDataPk.toString();
};
