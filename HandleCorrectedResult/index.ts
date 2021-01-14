import { AzureFunction, Context } from '@azure/functions';
import { ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';

const handleCorrectedResult: AzureFunction = async function (
  context: Context,
  groupedResults: ResultDataDTO[],
): Promise<void> {
  context.log('[ServiceBus] Tier Classification function processed message', groupedResults);

  if (!(Array.isArray(groupedResults) && groupedResults.length > 0)) {
    context.log('Given result data is not a valid array.');
    return;
  }

  // TODO - data processing to be done in next subtasks
  // For now, forward everything to classification topic

  await sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, groupedResults);
};

export default handleCorrectedResult;
