import { AzureFunction, Context } from '@azure/functions';
import { ICreateImmediatePdf } from '../types';
import * as apiClient from '../services/api-client';
import { RightFax } from '../types/RightFax';
import { sendToServiceBusTopic } from '../utils/serviceBus';

interface GenerateImmediateReportMessage {
  id: number;
  shouldSendFax: boolean;
}

const HandleGenerateImmediatePdfFunction: AzureFunction = async function (
  context: Context,
  message: GenerateImmediateReportMessage,
): Promise<void> {
  context.log.info('ServiceBus topic trigger function for generate immediate PDF for alert:', message.id);

  const pdf: ICreateImmediatePdf = {
    alertId: message.id,
    shouldCreateRightFaxJob: message.shouldSendFax,
  };

  try {
    const rightFaxData: RightFax[] = await apiClient.generateImmediatePdf(pdf);

    context.log.info('Generation PDF for:', pdf);
    context.log.info(`Have generate: ${rightFaxData.length} RightFaxJobs`);
    context.log.info(`Should send PDF to rightfax: ${message.shouldSendFax ? 'YES' : 'NO'}`);

    if (!rightFaxData.length) {
      context.log.info(`No RightFax data to print. Unable to find print/fax info for alert ${message.id}`);
      return;
    }

    if (message.shouldSendFax) {
      await sendToServiceBusTopic(process.env.RIGHT_FAX_JOB_REPORT_TOPIC, rightFaxData);
    }
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);

    try {
      await apiClient.logException({
        process: 'HandleGenerateImmediatePdfFunction',
        errorText: 'An exception occurred while calling the API to create a pdf (generateImmediatePdf())',
        errorData: {
          message: e.message,
          rawException: e,
        },
        processData: {
          input: message,
        },
      });
    } catch {
      context.log.error('[ERROR] Unable to log exception.');
    }

    throw e;
  }
};

export default HandleGenerateImmediatePdfFunction;
