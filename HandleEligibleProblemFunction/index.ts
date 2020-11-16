import { AzureFunction, Context } from '@azure/functions';
import { IProblemHubDataDTO } from '../types/ProblemDataDTO';
import { ICreateProblemLogDTO } from '../types/problem';
import { createOrUpdateProblem } from './utils/problems';
import { createPlacProblemFromHubData } from './utils/create-plac-problem-from-hub-data';

const handleEligibleProblemsFunction: AzureFunction = async function (
  context: Context,
  problemItem: IProblemHubDataDTO,
): Promise<void> {
  context.log('[ServiceBus] Problem Log function processed message', problemItem);

  if (!problemItem) {
    context.log('Given problem data is not a valid object.');
    return;
  }

  try {
    // Step 1: create problem log entity
    const payload: Omit<ICreateProblemLogDTO, 'callBackTime'> = createPlacProblemFromHubData(problemItem);

    const problem = {
      ...payload,
      callBackTime: null, // TODO compute problem callback time
    };

    // Step 2: push problem to PLAC database
    await createOrUpdateProblem(problem);
  } catch (e) {
    context.log('[ERROR] Unable to create problem for given hub problem.', e.message);
  }
};

export default handleEligibleProblemsFunction;
