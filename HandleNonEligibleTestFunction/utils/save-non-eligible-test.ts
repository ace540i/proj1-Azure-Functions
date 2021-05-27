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

    const nonEligibleTest: INonEligibleTest = {
      requisitionId: nonEligibleMessage.resultData[0].requisitionId,
      accessionNo: nonEligibleMessage.resultData[0].accessionNumber,
      receivingFacility1: nonEligibleMessage.resultData[0].hlabNumber,
      patientId: nonEligibleMessage.resultData[0].patientId,
      compoundTestCode: nonEligibleMessage.resultData[0].orderTestCode,
      rrEntityJson: JSON.stringify(nonEligibleMessage.resultData),
      rejectionReason: nonEligibleMessage.reason,
      lastUpdatedTime: moment.utc(lastUpdatedItem.lastUpdatedDate).toISOString(),
      timeCreated: moment.utc(lastUpdatedItem.createdBy).toISOString(),
    };

    let result = await apiClient.searchNonEligibleTest(nonEligibleTest);

    if (result) {
      result = await apiClient.updateNonEligibleTest(nonEligibleTest, (result as Record<string, string>).id);
    } else {
      result = await apiClient.createNonEligibleTest(nonEligibleTest);
    }

    return result;
  } catch (e) {
    throw new Error(`Error while saving non-eligible test ${e.message}`);
  }
};
