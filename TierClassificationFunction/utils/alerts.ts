import { omit } from 'lodash';
import { IACTestResult, IAlertDTO, IAlertDataWithResults, ICreateAlertDTO, ISavedTestResult } from '../../types';
import * as apiClient from '../../services/api-client';
import { QueueStatusEnum, QueueStatusReasonEnum } from '../../types/AlertHistoryEnums';

export const pushAlertToPlac = async (alert: IAlertDataWithResults): Promise<IAlertDTO> => {
  const savedAlert = await createOrUpdateAlert(omit(alert, 'testResults'), alert.testResults[0].resultTestCode);

  for (const testResult of alert.testResults) {
    await createOrUpdateTestResult(savedAlert.id, testResult);
  }

  return savedAlert;
};

export const createOrUpdateAlert = async (alert: ICreateAlertDTO, resultTestCode?: string): Promise<IAlertDTO> => {
  let existingAlert: IAlertDTO | null;

  // Note: for now, we'll group only if orderMthod is 'micro'. Special cases could be implemented later
  if (alert.orderMethod.toLowerCase() === 'micro') {
    existingAlert = await apiClient.getExistingAlert(alert);
  } else {
    existingAlert = await apiClient.getExistingAlertForResultCode(alert, resultTestCode);
  }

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

export const createAlertHistoryItem = async (alertId: number): Promise<void> => {
  await apiClient.createAlertHistoryItem({
    alertId,
    user: 'System',
    contactName: null,
    userNotes: null,
    callBackByTime: null,
    queueStatus: QueueStatusEnum.RECEIVED,
    queueStatusReason: QueueStatusReasonEnum.RECEIVED,
  });
};
