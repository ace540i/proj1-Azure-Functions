import { IPatientInformation, IACTestResult, IACAlert, ResultDataDTO } from '../../types';
import { mapToObject, mappingACAlert, mappingACTestResults, mappingIPatientInformation } from '../../utils/mapper';

const mapToACAlert = (itemDTO: ResultDataDTO): IACAlert => mapToObject<IACAlert>(mappingACAlert, itemDTO);

const mapToACTestResult = (itemsDTO: ResultDataDTO[]): IACTestResult[] => {
  const testResults: IACTestResult[] = [];

  for (const item of itemsDTO)
    testResults.push(mapToObject<IACTestResult>(mappingACTestResults, (item as unknown) as IACTestResult));

  return testResults;
};

const mapToIPatientInformation = (itemDTO: ResultDataDTO): IPatientInformation =>
  mapToObject<IPatientInformation>(mappingIPatientInformation, itemDTO);

export const createAlertObjectFromResultItem = (resultItems: ResultDataDTO[]): IACAlert => {
  if (!(Array.isArray(resultItems) && resultItems.length > 0)) throw new Error('Result items is empty');

  const data: ResultDataDTO = resultItems[0];

  const alert: IACAlert = mapToACAlert(data);
  alert.testResults = mapToACTestResult(resultItems);
  alert.patientInformation = mapToIPatientInformation(data);

  return alert;
};
