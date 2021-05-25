import { IACTestResult, IAlertDataWithResults, ResultDataDTO } from '../../types';
import { mapToObject, mappingACAlert, mappingACTestResults } from '../../utils/mapper';

const mapToACAlert = (itemDTO: ResultDataDTO): IAlertDataWithResults =>
  mapToObject<IAlertDataWithResults>(mappingACAlert, itemDTO);

export const mapToACTestResult = (itemsDTO: ResultDataDTO[]): IACTestResult[] => {
  const testResults: IACTestResult[] = [];

  for (const item of itemsDTO) {
    testResults.push({
      ...mapToObject<IACTestResult>(mappingACTestResults, item),
    });
  }

  return testResults;
};

export const createAlertObjectFromResultItem = (resultItems: ResultDataDTO[]): IAlertDataWithResults => {
  if (!(Array.isArray(resultItems) && resultItems.length > 0)) throw new Error('Result items is empty');

  const data: ResultDataDTO = resultItems[0];

  const alert: IAlertDataWithResults = mapToACAlert(data);
  alert.testResults = mapToACTestResult(resultItems);

  return alert;
};
