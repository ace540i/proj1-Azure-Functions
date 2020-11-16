import { AzureFunction, Context } from '@azure/functions';
import { IProblemHubDataDTO } from '../types/ProblemDataDTO';

const handleNonEligibleProblem: AzureFunction = async function (
  context: Context,
  nonEligibleProblem: IProblemHubDataDTO,
): Promise<void> {
  context.log('ServiceBus topic NonEligibleProblem trigger function processing message', nonEligibleProblem);
  try {
    // TODO do we save the non-eligible problem?
    //  await saveNonEligibleProblem(nonEligibleProblem);

    context.log(`result of saving NonEligibleProblem`);
  } catch (e) {
    console.log(`Error in processing NonEligibleTest record: ${e.message}`);
    // upon error, Azure function is setup to retry processing a set number of times and move the message to DEAD-LETTER queue
    throw e;
  }
};

export default handleNonEligibleProblem;
