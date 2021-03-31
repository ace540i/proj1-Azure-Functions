import { omit, orderBy } from 'lodash';
import moment from 'moment';
import {
  IACTestResult,
  IAlertDTO,
  IAlertDataWithResults,
  ICreateAlertDTO,
  ISavedTestResult,
  IFacilityDetails,
  AlertHistoryEntry,
} from '../../types';
import * as apiClient from '../../services/api-client';
import { QueueStatusEnum, QueueStatusReasonEnum } from '../../types/AlertHistoryEnums';
import { QueueStatusEnum as AlertQueueStatusEnum } from '../../types';
import { computeCallbackTime } from './callback-time/compute-callback-time';
import { hasAlertChanged } from '../../HandleCorrectedResult/utils/functions';
import { PatientTypeEnum } from '../types';

export const pushAlertToPlac = async (alert: IAlertDataWithResults): Promise<IAlertDTO> => {
  const lastUpdateTime = getLastUpdateTime(alert);

  const savedAlert = await createOrUpdateAlert(
    omit(alert, 'testResults'),
    alert.testResults[0].resultTestCode,
    lastUpdateTime,
  );

  for (const testResult of alert.testResults) {
    await createOrUpdateTestResult(savedAlert.id, testResult);
  }

  return savedAlert;
};

export const getLastUpdateTime = (alert: IAlertDataWithResults): string | null => {
  if (alert.testResults && alert.testResults.length > 0) {
    return orderBy(alert.testResults, ['lastUpdateTime'], ['desc'])[0].lastUpdateTime;
  }

  return null;
};

export const getLastHistoryTime = (historyEntries: AlertHistoryEntry[]): string | null => {
  if (historyEntries && historyEntries.length > 0) {
    return orderBy(historyEntries, ['timeCreated'], ['desc'])[0].timeCreated;
  }

  return null;
};

export const createOrUpdateAlert = async (
  alert: ICreateAlertDTO,
  resultTestCode?: string,
  lastUpdateTime?: string,
): Promise<IAlertDTO> => {
  let existingAlert: IAlertDTO | null;

  // Note: for now, we'll group only if orderMthod is 'micro'. Special cases could be implemented later
  if (alert.orderMethod.toLowerCase() === 'micro') {
    existingAlert = await apiClient.getExistingAlert(alert);
  } else {
    existingAlert = await apiClient.getExistingAlertForResultCode(alert, resultTestCode);
  }

  let savedAlert: IAlertDTO;

  if (existingAlert) {
    const lastHistoryItemTime = getLastHistoryTime(existingAlert.historyEntries);

    // If test result has been updated before the most recent alert history item, do not overwrite alert
    if (lastHistoryItemTime && moment(lastUpdateTime).isBefore(lastHistoryItemTime)) {
      return existingAlert;
    }

    savedAlert = await apiClient.updateAlert(existingAlert.id, alert);

    if (hasAlertChanged(existingAlert, savedAlert)) {
      await apiClient.createAlertHistoryItem({
        alertId: savedAlert.id,
        user: 'System',
        contactName: null,
        userNotes: `Alert/exception updated from ${existingAlert.tier} to ${savedAlert.tier}`,
        callBackByTime: savedAlert.callBackByTime,
        queueStatus: savedAlert.queueStatus,
        queueStatusReason: QueueStatusReasonEnum.RECEIVED,
      });
    }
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

export const applyTier1Exception = async (
  alert: IAlertDataWithResults,
  patientType: number,
  facility: IFacilityDetails,
): Promise<IAlertDataWithResults> => {
  if (isTier1Exception(alert) && alert.orderMethod.toLowerCase() === 'micro') {
    const existingAlert = await apiClient.getExistingAlert(alert);

    if (!existingAlert) {
      return alert;
    }

    if (
      existingAlert.queueStatus === AlertQueueStatusEnum.CALL ||
      existingAlert.queueStatus === AlertQueueStatusEnum.CALLBACK
    ) {
      // Alert should be Tier 1, and should maintain its current QueueStatus and CallBackByTime

      return {
        ...alert,
        queueStatus: existingAlert.queueStatus,
        callBackByTime: existingAlert.callBackByTime,
      };
    } else if (existingAlert.queueStatus === AlertQueueStatusEnum.DONE) {
      // Alert should be downgraded to Tier 2, callback time should be recalculated
      alert.tier = 2;
      alert.queueStatus = AlertQueueStatusEnum.CALL;
      alert.callBackByTime = await computeCallbackTime(2, patientType, facility);

      return {
        ...alert,
        tier: 2,
        queueStatus: AlertQueueStatusEnum.CALL,
        callBackByTime: await computeCallbackTime(2, patientType, facility),
      };
    }
  }

  return alert;
};

const isTier1Exception = (alert: ICreateAlertDTO): boolean => {
  // These test codes must be reported as tier 1 only if existing alert is still in CALL / CALLBACK status
  const tier1Exceptions = ['750', '750A', '750B', '764', '736', '777'];
  const doesTestCodeMatch = tier1Exceptions.includes(alert.orderTestCode);

  return doesTestCodeMatch && alert.tier === 1;
};

export const shouldBeIncludedInSummaryReport = (alert: IAlertDTO, patientType: number): boolean => {
  if (patientType === PatientTypeEnum.SF) {
    return false;
  }

  // Ignore tier 3 and 4 for COVID results
  if (alert.orderTestCode === '8410' && (alert.tier === 3 || alert.tier === 4)) {
    return false;
  }

  return true;
};
