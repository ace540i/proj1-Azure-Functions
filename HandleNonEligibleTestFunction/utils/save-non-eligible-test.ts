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
  try {
    if (nonEligibleMessage.resultData.length === 0) throw new Error('ResultData is empty');

    const nonEligibleTest: INonEligibleTest = {
      requisitionId: nonEligibleMessage.resultData[0].requisitionId,
      accessionNo: nonEligibleMessage.resultData[0].accessionNo,
      receivingFacility1: nonEligibleMessage.resultData[0].receivingFacility1,
      patientId: nonEligibleMessage.resultData[0].patientId,
      compoundTestCode: nonEligibleMessage.resultData[0].compoundTestCode,
      rrEntityJson: JSON.stringify(nonEligibleMessage.resultData),
      rejectionReason: nonEligibleMessage.reason,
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
