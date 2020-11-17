import { AzureFunction, Context } from '@azure/functions';
import { IProblemHubDataDTO, IProblemTypeLookupInfo, ICreateProblemLogDTO } from '../types';
import { createOrUpdateProblem } from './utils/problems';
import { createPlacProblemEntity } from './utils/create-plac-problem-entity';
import * as apiClient from '../services/api-client';
import { hubLocationMapper } from '../utils/mapper/location';

const handleEligibleProblemsFunction: AzureFunction = async function (
  context: Context,
  { problemItem, lookupItem }: { problemItem: IProblemHubDataDTO; lookupItem: IProblemTypeLookupInfo },
): Promise<void> {
  context.log('[ServiceBus] Problem Log function processed message', problemItem);

  if (!problemItem) {
    context.log('Given problem data is not a valid object.');
    return;
  }

  try {
    // Step 1: create problem log entity

    const facilityItem = await apiClient.fetchFacilityDetailByLocation(
      problemItem.hlabFacilityNum,
      hubLocationMapper[problemItem.labLocation] as string,
    );

    const payload: ICreateProblemLogDTO = createPlacProblemEntity(problemItem, facilityItem, lookupItem);

    // Step 2: push problem to PLAC database
    await createOrUpdateProblem(payload);
  } catch (e) {
    context.log('[ERROR] Unable to create problem for given hub problem.', e.message);
  }
};

export default handleEligibleProblemsFunction;
