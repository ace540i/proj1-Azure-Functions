import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment-timezone';
import { chunk, flatten } from 'lodash';
import { getLastRunTimeISO } from '../DataImportFunction/utils';
import { IProblemLogDTO, ProblemStatusEnum, ProblemStatusReasonEnum, ProblemTypesEnum } from '../types';
import * as apiClient from '../services/api-client';

const AutofaxProblemsToClose: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function AutofaxProblemsToClose at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeISO(userDefinedStartTime || lastRunTime);

  try {
    context.log.info('Fetching items updated after: ', lastRunTimeInUTC);
    // Step 1 : get all active problems with problem types ECMPD & MCC
    const problems: IProblemLogDTO[] = flatten(
      await Promise.all([
        await apiClient.queryActiveProblems({ problemType: ProblemTypesEnum.ECMPD }),
        await apiClient.queryActiveProblems({ problemType: ProblemTypesEnum.MCC }),
      ]),
    );

    // problem ids for problems to be moved to DONE problem status
    const problemIds: number[] = [];

    for (const problem of problems) {
      if (problem.problemStatus === ProblemStatusEnum.DONE) {
        continue;
      }

      const now = moment.utc().toISOString();
      const timeCreated = moment(problem.timeCreated);

      // Step 2 : check if problems were created less than 5 days ago
      if (Math.abs(timeCreated.diff(now, 'days')) < 5) {
        continue;
      }

      // Step 3 : add problem id to be moved to done
      problemIds.push(problem.id);
    }

    if (!problemIds.length) {
      context.log.info(`No problems with type ECMPD & MCC to update: ${problems.length}`);
      return;
    }

    let savedProblems: IProblemLogDTO[] = [];
    for (const ids of chunk(problemIds, 500)) {
      // Step 4 : update targeted problems to update problem status to done
      const list = await apiClient.patchProblemStatus({
        problemIds: ids,
        problemStatus: ProblemStatusEnum.DONE,
        problemStatusReason: ProblemStatusReasonEnum.NO_CALL_REQUIRED,
      });

      savedProblems = [...savedProblems, ...list];
    }

    context.log.info(
      `Problem count with type ECMPD & MCC moved to done: ${savedProblems.map((problem) => problem.id)}`,
    );
  } catch (e) {
    context.log.error(
      `Error while executing AutofaxProblemsToClose cron job with lastRunTimeInUTC ${lastRunTimeInUTC}.`,
    );
    context.log.error(e.message);
    throw e;
  }
};

export default AutofaxProblemsToClose;
