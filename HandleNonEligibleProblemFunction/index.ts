import { AzureFunction, Context } from '@azure/functions';
import { saveNonEligibleProblem } from './utils/save-non-eligible-problem';
import { IProblemHubDataDTO } from '../types';

const handleNonEligibleProblem: AzureFunction = async function (
  context: Context,
  nonEligibleProblem: IProblemHubDataDTO,
): Promise<void> {
  context.log('ServiceBus topic NonEligibleProblem trigger function processing message', nonEligibleProblem);
  try {
    const result = await saveNonEligibleProblem(nonEligibleProblem);

    context.log(`result of saving NonEligibleProblem ${result}`);
  } catch (e) {
    console.log(`Error in processing NonEligibleTest record: ${e.message}`);
    // upon error, Azure function is setup to retry processing a set number of times and move the message to DEAD-LETTER queue
    throw e;
  }
};

export default handleNonEligibleProblem;
