import { AzureFunction, Context } from '@azure/functions';
import moment from 'moment-timezone';
import { get } from 'lodash';
import * as apiClient from '../services/api-client';
import { getActiveRightFaxJobs, getRightFaxStatus, updateRightFaxJobStatus } from '../services/api-client';
import { IRightFax, IRightFaxItem, IRightFaxJob, RightFaxStatusEnum } from '../types/RightFax';
import ServiceBusBuffer from '../utils/service-bus/ServiceBusBuffer';
const serviceBusBuffer = new ServiceBusBuffer();
const ACTIVE_JOBS_HOURS = 24; // represent the amount of hours during which jobs are active

const handleRightFaxJobStatus: AzureFunction = async function (context: Context): Promise<void> {
  serviceBusBuffer.context = context;
  const activeHours = Number(get(process.env, 'ACTIVE_JOBS_HOURS', ACTIVE_JOBS_HOURS));
  try {
    context.log.info('Start job: ', moment().utc().seconds(0).milliseconds(0).toISOString());

    const jobs: IRightFaxJob[] = await getActiveRightFaxJobs(activeHours);

    context.log.info(`Get ${jobs.length} active jobs...`);

    for (const job of jobs) {
      if (job.jobIdentifier) {
        const rightFax: IRightFax = await getRightFaxStatus(job.jobIdentifier);

        if (rightFax.Items.length > 0) {
          const item: IRightFaxItem = rightFax.Items[0];

          if (item.Condition !== job.status) {
            context.log.info(`Update status for job ${job.jobIdentifier}: status changed => ${item.Condition}`);
            await updateRightFaxJobStatus(job.jobIdentifier, { status: item.Condition });
          } else {
            context.log.warn(`Skip update job ${job.jobIdentifier}: status did not change => ${job.status}`);
          }

          if (item.Condition === RightFaxStatusEnum.FAILED) {
            serviceBusBuffer.sendToServiceBusTopic(process.env.RIGHT_FAX_FAILED_TOPIC, {
              destination: job.destination,
              jobType: job.jobType,
              content: job.fileName,
            });
          }
        } else {
          context.log.warn(`Skip job ${job.jobIdentifier}: no right fax item`);
        }
      } else {
        context.log.warn(`Skip job! no jobIdentifier`);
      }
    }
    await serviceBusBuffer.execute();
    context.log.info('Finish job: ', moment().utc().seconds(0).milliseconds(0).toISOString());
  } catch (e) {
    context.log.error('[ERROR] Unable to run the rightFax job status update.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleRightFaxJobStatus',
        errorText: 'An exception occurred on rightFax job status update',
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

export default handleRightFaxJobStatus;
