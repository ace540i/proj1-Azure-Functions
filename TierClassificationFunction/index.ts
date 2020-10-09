import { AzureFunction, Context } from '@azure/functions';
import { ResultDataDTO } from '../types';
import { getSubtestClassification } from './utils/classification';
import { IClassificationRule, IEngineRule } from './types';
import { formatClassificationRuleForEngine } from './utils/rules';
import { createAlertObjectFromResultItem } from './utils/mapper-ac-alert';
import * as apiClient from '../services/api-client';
import { getFacilityTypeValue, getPatientTypeValue } from './utils/enum-mappers';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { computeTags } from './utils/tags';
import { locationMapper } from '../utils/mapper/location';

const tierClassificationFunction: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log('[ServiceBus] Tier Classification function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log('Given result data is not a valid array.');
    return;
  }

  // Array to store tier for each subresult, we will then return the highest one
  const tiers = [];

  // Step 1: fetch FacilityInfo from PLAC API
  // If no facility found, skip this test

  const facilityId = groupedResults[0].receivingFacility1;
  const eastWestFlag = groupedResults[0].eastWestFlag;

  let facility;
  let facilityType: number;
  let patientType: number;
  let tags: string[] = [];

  try {
    facility = await apiClient.fetchFacilityDetailByLocation(facilityId, locationMapper[eastWestFlag] as string);
    facilityType = getFacilityTypeValue(facility.intExtStudy as string);
    patientType = getPatientTypeValue(groupedResults[0].patientType);
    tags = computeTags(facility, groupedResults);
  } catch (e) {
    context.log('Error while fetching facility type, skipping.');
    context.log(e.message);
    return;
  }

  // Step 2 : fetch and evaluate applicable rules for each subtest, sorted by priority, from highest to lowest

  const testCode =
    groupedResults[0].orderMethod && groupedResults[0].orderMethod.toLowerCase() === 'micro'
      ? groupedResults[0].compoundTestCode
      : groupedResults[0].testCode;

  for (const subResult of groupedResults) {
    const dbRules: IClassificationRule[] = await apiClient.fetchClassificationRules(
      facilityType,
      patientType,
      testCode,
    );

    const engineRules: IEngineRule[] = [];

    if (Array.isArray(dbRules) && dbRules.length > 0) {
      for (const dbRule of dbRules) {
        try {
          engineRules.push(formatClassificationRuleForEngine(dbRule));
        } catch (e) {
          context.log(`Rule ${dbRule.id} is invalid and will be ignored.`, e.message);
        }
      }
    }

    if (engineRules && engineRules.length > 0) {
      tiers.push(await getSubtestClassification(subResult, engineRules));
    }
  }

  // Step 3A: If no Tier found, ignore the test - send it to 'non-eligible' service bus topic

  const highestTier = Math.max(...tiers);

  if (!tiers.length || !highestTier) {
    context.log('Sending to non-eligible topic');

    const reason = tiers.length > 0 ? 'No tier condition applies.' : 'No classification rule found.';

    sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason,
      resultData: groupedResults,
    });
    return;
  }

  // Step 3B : if a tier matches, create the alert, using PLAC API client

  const alert = {
    ...createAlertObjectFromResultItem(groupedResults),
    tier: highestTier,
    tags,
  };

  context.log('Sending alert with tier: ', highestTier);

  try {
    await apiClient.createAlert(alert);
  } catch (e) {
    context.log('[ERROR] Unable to create alert for given test.', e.message);
    // TODO: we'll need to handle this exception in a next story - to be defined
  }
};

export default tierClassificationFunction;
