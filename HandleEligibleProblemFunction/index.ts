import { AzureFunction, Context } from '@azure/functions';
import {
  IProblemHubDataDTO,
  IProblemTypeLookupInfo,
  ICreateProblemLogDTO,
  IProblemLogDTO,
  ProblemTypesEnum,
} from '../types';
import { createOrUpdateProblem } from './utils/problems';
import { createPlacProblemEntity } from './utils/mapper-plac-problem';
import * as apiClient from '../services/api-client';
import { sendToServiceBusQueue } from '../utils/service-bus/serviceBus';
import { getProblemTypeData } from './utils/problem-type-data';
import { hubLocationMapper } from '../utils/mapper/location';
import ServiceBusBuffer from '../utils/service-bus/ServiceBusBuffer';
/*
 * in a servicebus function,
 * this buffer instance is shared through different function instances
 *  in the same worker process
 */
const serviceBusBuffer = new ServiceBusBuffer();
const handleEligibleProblems: AzureFunction = async function (
  context: Context,
  { problemItem, lookupItem }: { problemItem: IProblemHubDataDTO; lookupItem: IProblemTypeLookupInfo },
): Promise<void> {
  context.log.info('[ServiceBus] Problem Log function processed message', problemItem);

  if (!problemItem) {
    context.log.error('Given problem data is not a valid object.');
    return;
  }

  try {
    // Step 1: create problem log entity
    const location: string = hubLocationMapper[problemItem.labLocation.toLowerCase()];
    const facilityItem = await apiClient.fetchFacilityDetailByLocation(problemItem.hlabFacilityNum, location);

    const payload: ICreateProblemLogDTO = createPlacProblemEntity(problemItem, facilityItem, lookupItem);

    // Step 2: push problem to PLAC database
    const problem: IProblemLogDTO = await createOrUpdateProblem({
      ...payload,
      problemTypeDataJson: await getProblemTypeData(problemItem, context),
    });

    if (problem.problemType === ProblemTypesEnum.DDOV) {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_DDOV_QUEUE. Problem type is: ${problem.problemType}`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_DDOV_QUEUE, { id: problem.id });
    }

    if (problem.problemType === ProblemTypesEnum.NCTP && problem.hlabFacilityAccountNumber.slice(-1) === 'E') {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_NCTP_QUEUE`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_NCTP_QUEUE, { id: problem.id });
    }
    if (problem.problemType === ProblemTypesEnum.NO) {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_NO_QUEUE`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_NO_QUEUE, { id: problem.id });
    }
    if (problem.problemType === ProblemTypesEnum.TNT) {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_TNT_QUEUE`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_TNT_QUEUE, { id: problem.id });
    }
    if (problem.problemType === ProblemTypesEnum.MCC) {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_MCC_QUEUE`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_MCC_QUEUE, { id: problem.id });
    }
    if (problem.problemType === ProblemTypesEnum.MPD) {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_MPD_QUEUE`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_MPD_QUEUE, { id: problem.id });
    }
    if (problem.problemType === ProblemTypesEnum.ECMPD) {
      context.log.info(`Send problem: ${problem.id} to PL_REPORT_ECMPD_QUEUE`);
      serviceBusBuffer.sendToServiceBusQueue(process.env.PL_REPORT_ECMPD_QUEUE, { id: problem.id });
    }
    await serviceBusBuffer.execute();
  } catch (e) {
    context.log.error('[ERROR] Unable to create problem for given hub problem.', e.message);
    throw e;
  }
};

export default handleEligibleProblems;
