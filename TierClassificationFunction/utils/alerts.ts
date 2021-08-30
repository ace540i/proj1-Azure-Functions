import { IAlertDTO, IAlertDataWithResults, ICreateAlertDTO, IFacilityDetails } from '../../types';
import * as apiClient from '../../services/api-client';
import { QueueStatusEnum as AlertQueueStatusEnum } from '../../types';
import { computeCallbackTime } from './callback-time/compute-callback-time';
import { PatientTypeEnum } from '../types';
import { QueueStatusEnum, QueueStatusReasonEnum } from '../../types/AlertHistoryEnums';

export const applyTier1Exception = async (
  alert: IAlertDataWithResults,
  patientType: number,
  facility: IFacilityDetails,
): Promise<IAlertDataWithResults> => {
  if (isTier1Exception(alert) && alert.orderMethod.toLowerCase() === 'micro') {
    const alertIdentifiers = {
      requisitionId: alert.requisitionId,
      accessionNumber: alert.accessionNumber,
      patientId: alert.patientId,
      hlabFacilityNumber: alert.hlabFacilityNumber,
      orderTestCode: alert.orderTestCode,
      orderMethod: alert.orderMethod.toLowerCase(),
    };
    const existingAlert = await apiClient.searchExistingAlert(alertIdentifiers);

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
  return !(alert.orderTestCode === '8410' && [3, 4].includes(alert.tier));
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
