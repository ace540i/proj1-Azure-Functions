export interface IUniqueAkertKeyParameters {
  testCategory: string;
  requisitionId: string;
  accessionNumber: string;
  orderTestCode: string;
  alertCallDataPk: number;
}

export const getAlertUniqueKey = (parameters: IUniqueAkertKeyParameters): string => {
  if (parameters.testCategory?.toLowerCase() === 'micro') {
    return `${parameters.requisitionId}_${parameters.accessionNumber}_${parameters.orderTestCode}`;
  }
  return parameters.alertCallDataPk.toString();
};
