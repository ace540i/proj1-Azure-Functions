import { omit } from 'lodash';
import { IACTestResult, IAlertDTO, IAlertDataWithResults, ICreateAlertDTO, ISavedTestResult } from '../../types';
import * as apiClient from '../../services/api-client';

export const pushAlertToPlac = async (alert: IAlertDataWithResults): Promise<void> => {
  const savedAlert = await createOrUpdateAlert(omit(alert, 'testResults'), alert.testResults[0].resultTestCode);

  for (const testResult of alert.testResults) {
    await createOrUpdateTestResult(savedAlert.id, testResult);
  }
};

export const createOrUpdateAlert = async (alert: ICreateAlertDTO, resultTestCode: string): Promise<IAlertDTO> => {
  const existingAlert: IAlertDTO = await apiClient.getExistingAlert(alert, resultTestCode);

  let savedAlert;

  if (existingAlert) {
    savedAlert = await apiClient.updateAlert(existingAlert.id, alert);
  } else {
    savedAlert = await apiClient.createAlert(alert);
  }

  return savedAlert;
};

export const createOrUpdateTestResult = async (
  alertId: number,
  testResult: IACTestResult,
): Promise<ISavedTestResult> => {
  const existingItem: ISavedTestResult = await apiClient.getExistingTestResult(alertId, testResult.resultTestCode);

  let savedItem;

  if (existingItem) {
    savedItem = await apiClient.updateTestResult(existingItem.id, testResult);
  } else {
    savedItem = await apiClient.createTestResult(alertId, testResult);
  }

  return savedItem;
};
