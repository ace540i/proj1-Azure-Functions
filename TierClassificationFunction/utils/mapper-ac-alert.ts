import { IACTestResult, ICreateAlertDTO, ResultDataDTO } from '../../types';
import { mapToObject, mappingACAlert, mappingACTestResults } from '../../utils/mapper';

const mapToACAlert = (itemDTO: ResultDataDTO): ICreateAlertDTO => mapToObject<ICreateAlertDTO>(mappingACAlert, itemDTO);

const mapToACTestResult = (itemsDTO: ResultDataDTO[]): IACTestResult[] => {
  const testResults: IACTestResult[] = [];

  for (const item of itemsDTO)
    testResults.push(mapToObject<IACTestResult>(mappingACTestResults, (item as unknown) as IACTestResult));

  return testResults;
};

export const createAlertObjectFromResultItem = (resultItems: ResultDataDTO[]): ICreateAlertDTO => {
  if (!(Array.isArray(resultItems) && resultItems.length > 0)) throw new Error('Result items is empty');

  const data: ResultDataDTO = resultItems[0];

  const alert: ICreateAlertDTO = mapToACAlert(data);
  alert.testResults = mapToACTestResult(resultItems);

  return alert;
};
