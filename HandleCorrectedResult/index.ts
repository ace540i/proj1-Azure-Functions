import { AzureFunction, Context } from '@azure/functions';
import { getPatientTypeValue } from '../TierClassificationFunction/utils/enum-mappers';
import { ResultDataDTO } from '../types';
import { getFacilityInfo, IFacilityInfoResponse } from '../utils/facilities';
import { isCancelCorrectedTestCodeExcluded } from '../utils/exclusions';
import { discardSubGroup, processSubGroup, sendMessages } from './utils/functions';

const handleCorrectedResult: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log.info('[ServiceBus] HandleCorrectedResult function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log.error('Given result data is not a valid array.');
    return;
  }

  // Get facility and patient info
  // If no facility found, skip this test

  const patientType: number = getPatientTypeValue(groupedResults[0].patientType);
  const facilityId = groupedResults[0].hlabNumber;
  const facilityAccountId = groupedResults[0].accountNumber ? groupedResults[0].accountNumber : '';

  let facilityInfo: IFacilityInfoResponse | null = null;

  try {
    facilityInfo = await getFacilityInfo(facilityId, facilityAccountId);
  } catch (e) {
    context.log.error('Facility not found, skipping corrected result.');
    return;
  }

  if (groupedResults[0].testCategory && groupedResults[0].testCategory.toLowerCase() === 'micro') {
    if (isCancelCorrectedTestCodeExcluded(groupedResults)) {
      discardSubGroup(groupedResults);
    } else {
      await processSubGroup(context, groupedResults, facilityInfo.facility, facilityInfo.facilityType, patientType);
    }
  } else {
    for (const subResult of groupedResults) {
      if (isCancelCorrectedTestCodeExcluded([subResult])) {
        discardSubGroup([subResult]);
        break;
      }

      await processSubGroup(context, [subResult], facilityInfo.facility, facilityInfo.facilityType, patientType);
    }
  }
  await sendMessages();
};

export default handleCorrectedResult;
