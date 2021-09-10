import { Context } from '@azure/functions';
import { find, omit } from 'lodash';
import { fetchAllLookupItems } from '../../services/api-client';
import { IProblemHubDataDTO, IProblemTypeLookup, ProblemTypesValues } from '../../types';
import { enumValueToIndex } from '../../utils/enumArray';
import ServiceBusBuffer from '../../utils/service-bus/ServiceBusBuffer';

let serviceBusBuffer: ServiceBusBuffer | null = null;
export const sendToServiceBusCallback = async (problems: IProblemHubDataDTO[], context: Context): Promise<void> => {
  context.log.info('Found following number of problem logs: ', problems.length);
  serviceBusBuffer = serviceBusBuffer ?? new ServiceBusBuffer();
  serviceBusBuffer.context = context;
  // Step 2 : fetch all problem types lookup from plac.api
  const lookupItems: IProblemTypeLookup[] = await fetchAllLookupItems();

  // Step 3 : classify problems by eligible or non-eligible and send to proper service bus
  problems.forEach(async (problem) => {
    try {
      const lookupItem = find(lookupItems, {
        problemType: enumValueToIndex(ProblemTypesValues, problem.problemTypeCode),
      });

      if (lookupItem) {
        serviceBusBuffer.sendToServiceBusTopic(process.env.ELIGIBLE_PROBLEM_TOPIC, {
          problemItem: problem,
          lookupItem: omit(lookupItem, 'id', 'problemType', 'problemTypeName'),
        });
      } else {
        serviceBusBuffer.sendToServiceBusTopic(process.env.NON_ELIGIBLE_PROBLEM_TOPIC, problem);
      }
    } catch (e) {
      console.log('Error delivering problem:', problem, e);
      throw new Error(`Error delivering problem , ${e.message}`);
    }
  });
  await serviceBusBuffer.execute();
};
