import moment from 'moment-timezone';
import { AzureFunction, Context } from '@azure/functions';
import { get } from 'lodash';
import * as apiClient from '../services/api-client';
import { IRightFaxJob } from '../types/RightFax';
import { emailRightFaxJobs, getPendingRightFaxJobs } from '../services/api-client';

const RIGHTFAX_JOB_STATUS_FROM_TIME = 2880; // minutes for 2 days

const handleFailedRightFaxJobs: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('Start job: ', moment().utc().seconds(0).milliseconds(0).toISOString());

  try {
    // get all pending right fax jobs for the last two days
    const now = moment.utc().toISOString();
    const rightJobStatusFromTime = Number(
      get(process.env, 'RIGHTFAX_JOB_STATUS_FROM_TIME', RIGHTFAX_JOB_STATUS_FROM_TIME),
    );
    const lastTwoDays = moment.utc().startOf('day').subtract(rightJobStatusFromTime, 'minutes').toISOString();

    const jobs: IRightFaxJob[] = await getPendingRightFaxJobs(lastTwoDays, now);
    context.log.info(`Get ${jobs.length} pending jobs...`);

    if (!jobs.length) {
      context.log.info(`No jobs in pending status`);
      return;
    }

    const jobIdentifierIds = jobs.map((job) => job.jobIdentifier);

    // send email for pending right fax jobs
    await emailRightFaxJobs(jobIdentifierIds);
  } catch (e) {
    context.log.error('[ERROR] Unable to get/email the pending rightFax jobs.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleFailedRightFaxJobs',
        errorText: 'An exception occurred while getting/emailing the rightFax jobs',
        errorData: {
          message: e.message,
          rawException: e,
        },
      });
    } catch {
      context.log.error('[ERROR] Unable to log exception.');
    }

    throw e;
  }
};

export default handleFailedRightFaxJobs;
