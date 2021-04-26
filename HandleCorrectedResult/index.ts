import { AzureFunction, Context } from '@azure/functions';
import { ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { isTestCodeExcluded } from './utils/exclusions';
import { getPatientTypeValue } from '../TierClassificationFunction/utils/enum-mappers';
import { getFacilityInfo, IFacilityInfoResponse } from '../utils/facilities';
import { processSubGroup } from './utils/functions';

const handleCorrectedResult: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log.info('[ServiceBus] HandleCorrectedResult function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log.error('Given result data is not a valid array.');
    return;
  }

  // Step 1 : Handle excluded codes

  if (isTestCodeExcluded(groupedResults)) {
    await sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason: 'Corrected result test code is in ignore list.',
      resultData: groupedResults,
    });
    return;
  }

  // Step 2 : get facility and patient info
  // If no facility found, skip this test

  const patientType: number = getPatientTypeValue(groupedResults[0].patientType);
  const facilityId = groupedResults[0].receivingFacility1;
  const facilityAccountId = groupedResults[0].receivingFacility2 ? groupedResults[0].receivingFacility2 : '';

  let facilityInfo: IFacilityInfoResponse | null = null;

  try {
    facilityInfo = await getFacilityInfo(facilityId, facilityAccountId);
  } catch (e) {
    context.log.error('Facility not found, skipping corrected result.');
    return;
  }

  if (groupedResults[0].orderMethod && groupedResults[0].orderMethod.toLowerCase() === 'micro') {
    await processSubGroup(context, groupedResults, facilityInfo.facility, facilityInfo.facilityType, patientType);
  } else {
    for (const subResult of groupedResults) {
      await processSubGroup(context, [subResult], facilityInfo.facility, facilityInfo.facilityType, patientType);
    }
  }
};

export default handleCorrectedResult;
