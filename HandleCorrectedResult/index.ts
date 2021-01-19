import { AzureFunction, Context } from '@azure/functions';
import { ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { isTestCodeExcluded } from './utils/exclusions';
import { parseReportableCorrections } from './utils/reportable';
import { hasExistingAlert } from './utils/entities';

const handleCorrectedResult: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log('[ServiceBus] Tier Classification function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log('Given result data is not a valid array.');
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

  // Step 2 : Split reportable corrections and other corrections, then send reportable corrections to TierClassification

  const { reportableCorrections, otherCorrections } = parseReportableCorrections(groupedResults);
  await sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, reportableCorrections);

  // Step 3 : Ignore the whole group if there is no matching alert

  if (!(await hasExistingAlert(otherCorrections[0]))) {
    await sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, {
      reason: 'Non existing alert for non-reportable corrected results.',
      resultData: otherCorrections,
    });
    return;
  }

  // TODO - Next steps to be done in next subtasks
};

export default handleCorrectedResult;
