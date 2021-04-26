import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment-timezone';
import { getLastRunTimeUTC } from '../DataImportFunction/utils';
import { ILockedProblemsDTO } from '../types';
import * as apiClient from '../services/api-client';

const lockedProblemsCleanUp: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function lockedProblemsCleanUp at:', timeStamp);

  const userDefinedStartTime = context.bindingData && context.bindingData.myTimer ? context.bindingData.myTimer : null;
  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeUTC(userDefinedStartTime || lastRunTime);

  try {
    context.log.info('Fetching items updated after: ', lastRunTimeInUTC);
    // Step 1 : get all locked problems from PLAC DB
    const lockedProblems: ILockedProblemsDTO[] = await apiClient.fetchAllLockedProblems();
    const expiredLockedProblemIds: number[] = [];

    for (const lockedProblem of lockedProblems) {
      const now = moment.utc().toISOString();
      const activeDateTime = moment(lockedProblem.lastActiveDateTime, 'YYYY-MM-DD HH:mm:ss Z');

      // Step 2 : check if locked problem's latest activity date time was updated in the last 5 mins
      if (Math.abs(activeDateTime.diff(now, 'minutes')) < 5) {
        continue;
      }

      expiredLockedProblemIds.push(lockedProblem.problemId);
    }

    // Step 3 : delete expired locked problems
    if (expiredLockedProblemIds.length > 0) {
      await apiClient.batchRemoveLockedProblems(expiredLockedProblemIds);
    }

    context.log.info('Deleted Locked Problems:', expiredLockedProblemIds.length);
  } catch (e) {
    context.log.error(
      `Error while executing lockedProblemsCleanUp cron job with lastRunTimeInUTC ${lastRunTimeInUTC}.`,
    );
    context.log.error(e.message);
    throw e;
  }
};

export default lockedProblemsCleanUp;
