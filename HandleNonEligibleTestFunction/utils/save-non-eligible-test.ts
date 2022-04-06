import moment from 'moment-timezone';
import { orderBy } from 'lodash';
import { INonEligibleMessage } from '../../types';
import * as apiClient from '../../services/api-client';
import { INonEligibleTest } from '../../types/INonEligibleTest';

/**
 * Persist all non eligible test records into NonEligibleTests table with valid rejection reason.
 * @param nonEligibleMessage - one alert record message that didn't qualify for alert call application
 */
export const saveNonEligibleTest = async (
  nonEligibleMessage: INonEligibleMessage,
): Promise<Record<string, unknown>> => {
  if (!nonEligibleMessage.resultData.length) {
    throw new Error('ResultData is empty');
  }

  try {
    const [lastUpdatedItem] = orderBy(nonEligibleMessage.resultData, ['lastUpdateTime'], ['desc']);
    const [resultData] = nonEligibleMessage.resultData;

    const nonEligibleTest: INonEligibleTest = {
      sourceAlertKey: resultData.alertCallDataPk.toString(),
      requisitionId: resultData.requisitionId,
      accessionNo: resultData.accessionNumber,
      receivingFacility1: resultData.hlabNumber,
      patientId: resultData.patientId,
      compoundTestCode: resultData.orderTestCode,
      rrEntityJson: JSON.stringify(nonEligibleMessage.resultData),
      rejectionReason: nonEligibleMessage.reason,
      lastUpdatedTime: moment.utc(lastUpdatedItem.lastUpdatedDate).toISOString(),
      timeCreated: moment.utc(resultData.createdDate).toISOString(),
    };

    const result = await apiClient.createOrReplaceNonEligibleTest(nonEligibleTest);

    return result;
  } catch (e) {
    throw new Error(`Error while saving non-eligible test ${e.message}`);
  }
};
