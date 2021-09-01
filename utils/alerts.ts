import { ResultDataDTO } from '../types';

export const getAlertUniqueKey = (resultDataDTO: ResultDataDTO): string => {
  if (resultDataDTO.testCategory?.toLowerCase() === 'micro') {
    return `${resultDataDTO.requisitionId}_${resultDataDTO.accessionNumber}_${resultDataDTO.orderTestCode}`;
  }
  return resultDataDTO.alertCallDataPk.toString();
};
