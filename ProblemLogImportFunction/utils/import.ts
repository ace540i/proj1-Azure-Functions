import { Context } from '@azure/functions';
import { find, omit } from 'lodash';
import { IProblemHubDataDTO, IProblemTypeLookup, ProblemTypesValues } from '../../types';
import { fetchAllLookupItems } from '../../services/api-client';
import { enumValueToIndex } from '../../utils/enumArray';
import { sendToServiceBusTopic } from '../../utils/serviceBus';

export const sendToServiceBusCallback = async (problems: IProblemHubDataDTO[], context: Context): Promise<void> => {
  context.log.info('Found following number of problem logs: ', problems.length);

  // Step 2 : fetch all problem types lookup from plac.api
  const lookupItems: IProblemTypeLookup[] = await fetchAllLookupItems();

  // Step 3 : classify problems by eligible or non-eligible and send to proper service bus

  const deliveredProblems = await Promise.all(
    problems.map(async (problem) => {
      try {
        const lookupItem = find(lookupItems, {
          problemType: enumValueToIndex(ProblemTypesValues, problem.problemTypeCode),
        });

        if (lookupItem) {
          await sendToServiceBusTopic(process.env.ELIGIBLE_PROBLEM_TOPIC, {
            problemItem: problem,
            lookupItem: omit(lookupItem, 'id', 'problemType', 'problemTypeName'),
          });
        } else {
          await sendToServiceBusTopic(process.env.NON_ELIGIBLE_PROBLEM_TOPIC, problem);
        }
      } catch (e) {
        console.log('Error delivering problem:', problem, e);
        throw new Error(`Error delivering problem , ${e.message}`);
      }
    }),
  );
};
