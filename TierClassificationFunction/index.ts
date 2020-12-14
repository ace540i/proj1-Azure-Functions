import { AzureFunction, Context } from '@azure/functions';
import { AlertTypesEnum, IAlertDataWithResults, ResultDataDTO } from '../types';
import { getClassificationByAbnormalFlag, getCustomTier, getSubtestClassification } from './utils/classification';
import { IClassificationRule, IEngineRule } from './types';
import { formatClassificationRuleForEngine } from './utils/rules';
import { createAlertObjectFromResultItem } from './utils/mapper-ac-alert';
import * as apiClient from '../services/api-client';
import { getFacilityTypeValue, getPatientTypeValue } from './utils/enum-mappers';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { computeTags } from './utils/tags';
import { locationMapper } from '../utils/mapper/location';
import { pushAlertToPlac } from './utils/alerts';
import { IFacilityDetails } from '../types/IFacilityDetails';
import { computeCallbackTime } from './utils/callback-time/compute-callback-time';

const tierClassificationFunction: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log('[ServiceBus] Tier Classification function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log('Given result data is not a valid array.');
    return;
  }

  // Step 1: fetch FacilityInfo from PLAC API
  // If no facility found, skip this test

  const facilityId = groupedResults[0].receivingFacility1;
  const eastWestFlag = groupedResults[0].eastWestFlag;

  let facility;
  let facilityType: number;
  let patientType: number;

  try {
    facility = await apiClient.fetchFacilityDetailByLocation(facilityId, locationMapper[eastWestFlag] as string);
    facilityType = getFacilityTypeValue(facility.intExtStudy as string);
    patientType = getPatientTypeValue(groupedResults[0].patientType);
  } catch (e) {
    context.log('Error while fetching facility type, skipping.');
    context.log(e.message);
    return;
  }

  if (groupedResults[0].orderMethod && groupedResults[0].orderMethod.toLowerCase() === 'micro') {
    await classifySubGroup(context, groupedResults, facility, facilityType, patientType);
  } else {
    for (const subResult of groupedResults) {
      await classifySubGroup(context, [subResult], facility, facilityType, patientType);
    }
  }
};

const classifySubGroup = async (
  context: Context,
  groupedResults: ResultDataDTO[],
  facility: IFacilityDetails,
  facilityType: number,
  patientType: number,
) => {
  // Used to compute classificationReason
  const reasoningSteps = [];

  // Array to store tier for each subresult, we will then return the highest one
  const tiers = [];

  // Custom tiers are defined if Custom Alert or Custom Exception flags are set in RR record
  const customTiers = [];

  // Abnormal Flag tiers are defined if Abnormal Flag for the result record is one of AA, AL, AH, EL, EH.
  const abnormalFlagTiers = [];

  const tags: string[] = computeTags(facility, groupedResults);
  let alertType = AlertTypesEnum.NORMAL;

  // Step 2 : fetch and evaluate applicable rules for each subtest, sorted by priority, from highest to lowest

  for (const subResult of groupedResults) {
    let subtestTier = 0;
    let subtestCustomTier = 0;
    let subtestAbnormalFlagTier = 0;

    const testCode =
      groupedResults[0].orderMethod && groupedResults[0].orderMethod.toLowerCase() === 'micro'
        ? subResult.compoundTestCode
        : subResult.testCode;

    const dbRules: IClassificationRule[] = await apiClient.fetchClassificationRules(
      facilityType,
      patientType,
      testCode,
    );

    const engineRules: IEngineRule[] = [];

    if (Array.isArray(dbRules) && dbRules.length > 0) {
      reasoningSteps.push(
        `Evaluating subtest ${subResult.testCode} with rules: ${dbRules
          .map((rule) => `${rule.id} (tier ${rule.tier})`)
          .join(', ')}.`,
      );

      for (const dbRule of dbRules) {
        try {
          engineRules.push(formatClassificationRuleForEngine(dbRule));
        } catch (e) {
          context.log(`Rule ${dbRule.id} is invalid and will be ignored.`, e.message);
        }
      }
    }

    if (engineRules && engineRules.length > 0) {
      subtestTier = await getSubtestClassification(subResult, engineRules);
      tiers.push(subtestTier);
    }

    if (subtestTier > 0) {
      reasoningSteps.push(`Subtest ${subResult.testCode} classified Tier ${subtestTier}.`);
    } else {
      reasoningSteps.push(`Subtest ${subResult.testCode} not classified.`);
    }

    subtestCustomTier = getCustomTier(subResult);

    if (subtestCustomTier) {
      customTiers.push(subtestCustomTier);
      reasoningSteps.push(`Subtest ${subResult.testCode} has a Custom tier of ${subtestCustomTier}.`);
    }

    // Check if any abnormal flags would classify for tiers
    // some times the abnormal flag can be blank or numm
    if (subResult.abnormalFlag && subResult.abnormalFlag.length === 2) {
      subtestAbnormalFlagTier = await getClassificationByAbnormalFlag(subResult);
      abnormalFlagTiers.push(subtestAbnormalFlagTier);
    }

    // Check if there is a Corrected flag

    if (subResult.resultComments && subResult.resultComments.indexOf('The previously reported result of') > -1) {
      alertType = AlertTypesEnum.CORRECTED;
    }
  }

  // Step 3: define highest computed tier

  const filteredComputedTiers = tiers.filter((tier) => tier > 0);
  const highestComputedTier: number = filteredComputedTiers.length ? Math.min(...filteredComputedTiers) : 0;

  reasoningSteps.push(`Highest Computed Tier is ${highestComputedTier}.`);

  // Step 3.1: define highest custom tier

  const highestCustomTier: number = customTiers.length ? Math.min(...customTiers) : 0;

  if (highestCustomTier > 0) {
    reasoningSteps.push(`Highest Custom Tier is ${highestCustomTier}.`);
  }

  // Step 3.2: define highest abnormal tier

  const filteredAbnormalTiers = abnormalFlagTiers.filter((tier) => tier > 0);
  const highestAbnormalTier: number = filteredAbnormalTiers.length ? Math.min(...filteredAbnormalTiers) : 0;

  if (highestAbnormalTier > 0) {
    reasoningSteps.push(`Highest Abnormal Tier is ${highestCustomTier}.`);
  }

  // Step 4: compare all tiers and take the lower one

  const eligibleTiers = [];

  if (highestComputedTier > 0) {
    eligibleTiers.push(highestComputedTier);
  }
  if (highestCustomTier > 0) {
    eligibleTiers.push(highestCustomTier);
  }
  if (highestAbnormalTier > 0) {
    eligibleTiers.push(highestAbnormalTier);
  }

  const highestTier = Math.min(...eligibleTiers);
  reasoningSteps.push(`Highest Tier is ${highestTier}.`);

  // Step 5A: If no Tier found, ignore the test - send it to 'non-eligible' service bus topic

  if (!tiers.length || !(highestTier >= 1 && highestTier <= 4)) {
    context.log('Sending to non-eligible topic');

    const reason = tiers.length > 0 ? 'No tier condition applies.' : 'No classification rule found.';

    sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason,
      resultData: groupedResults,
    });
    return;
  }

  // Step 5B : if a tier matches, create the alert, using PLAC API client

  reasoningSteps.push(`Alert classified as Tier ${highestTier}.`);

  const alert: IAlertDataWithResults = {
    ...createAlertObjectFromResultItem(groupedResults),
    tier: highestTier,
    tags,
    alertType,
    classificationReason: reasoningSteps.join(' '),
    callBackByTime: computeCallbackTime(highestTier, patientType, facility),
  };

  context.log('Sending alert with tier: ', highestTier);

  try {
    const savedAlert = await pushAlertToPlac(alert);
    sendToServiceBusTopic(process.env.IMMEDIATE_REPORT_TOPIC, { id: savedAlert.id });
    // @TODO: uncomment when the summary PDF is created
    // sendToServiceBusTopic(process.env.SUMMARY_REPORT_TOPIC, { id: savedAlert.id });
  } catch (e) {
    context.log('[ERROR] Unable to create alert for given test.', e.message);

    try {
      // TODO: in a next iteration, we will send a message to sbs-process-error service bus when it will be created in azure
      // API Client Call to be moved in a dedicated service bus triggered function

      await apiClient.logException({
        process: 'TierClassification',
        errorText: 'Exception occurred after call to pushAlertToPlac()',
        errorData: {
          message: e.message,
          rawException: e,
        },
        processData: {
          alertData: {
            ...alert,
          },
          functionPayload: {
            groupedResults,
            facility,
            facilityType,
            patientType,
          },
        },
      });
    } catch {
      context.log('[ERROR] Unable to log exception.');
    }

    // Make sure to rethrow the exception so that Azure can handle it
    throw e;
  }
};

export default tierClassificationFunction;
