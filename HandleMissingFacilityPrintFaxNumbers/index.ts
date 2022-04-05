import { AzureFunction, Context } from '@azure/functions';
import { uniq } from 'lodash';
import * as apiClient from '../services/api-client';
import { emailMissingFacilityPrintFaxNumbers } from '../services/api-client';
import { logQueueMessages } from '../utils/logger';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
const QUEUE = process.env.FACILITY_MISSING_PRINT_FAX_QUEUE;

const handleMissingFacilityPrintFaxNumbers: AzureFunction = async function (context: Context): Promise<void> {
  const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE, undefined, context, 'queue');
  context.log.info(
    'ServiceBus queue trigger function for sending email for Facilities with missing print and fax numbers',
  );

  const queueMessages = await messageLifecycleHandler.getMessages();
  logQueueMessages(context, queueMessages, 'MissingFacilityPrintFaxNumbers');
  try {
    const messages = queueMessages.map((queueMessage) => queueMessage.body);
    // remove any duplicate facility hlab numbers
    const uniqHlabNums = uniq(messages.map((message) => message.hlabNum));

    if (!uniqHlabNums.length) {
      context.log.info(`No facilities with missing fax or printers`);
      return;
    }

    // send email for facilities with missing fax and printers
    await emailMissingFacilityPrintFaxNumbers(uniqHlabNums);
    await messageLifecycleHandler.completeMessages();
  } catch (e) {
    context.log.error('[ERROR] Unable to email the facilities with missing fax and printers.', e.message);
    await messageLifecycleHandler.tryRetry();
    try {
      await apiClient.logException({
        process: 'HandleMissingFacilityPrintFaxNumbers',
        errorText: 'An exception occurred while emailing the facilities with missing fax and printers',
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

export default handleMissingFacilityPrintFaxNumbers;
