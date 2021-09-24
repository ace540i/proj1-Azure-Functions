import { AzureFunction, Context } from '@azure/functions';
import { uniq } from 'lodash';
import * as apiClient from '../services/api-client';
import { emailMissingFacilityPrintFaxNumbers } from '../services/api-client';
import { getQueueMessages } from '../utils/service-bus/serviceBus';

const handleMissingFacilityPrintFaxNumbers: AzureFunction = async function (context: Context): Promise<void> {
  try {
    context.log.info(
      'ServiceBus queue trigger function for sending email for Facilities with missing print and fax numbers',
    );
    const queue = process.env.FACILITY_MISSING_PRINT_FAX_QUEUE;
    const queueMessages = (await getQueueMessages<{ id: number }>(queue)).map((message) => message.body);

    // remove any duplicate facility hlab numbers
    const uniqHlabNums = uniq(queueMessages.map((message) => message.hlabNum));

    if (!uniqHlabNums.length) {
      context.log.info(`No facilities with missing fax or printers`);
      return;
    }

    // send email for facilities with missing fax and printers
    await emailMissingFacilityPrintFaxNumbers(uniqHlabNums);
  } catch (e) {
    context.log.error('[ERROR] Unable to email the facilities with missing fax and printers.', e.message);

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
