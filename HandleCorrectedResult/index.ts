import { AzureFunction, Context } from '@azure/functions';
import { ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';
import { isTestCodeExcluded } from './utils/exclusions';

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

  // TODO - data processing to be done in next subtasks
  // For now, forward everything to classification topic

  await sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, groupedResults);
};

export default handleCorrectedResult;
