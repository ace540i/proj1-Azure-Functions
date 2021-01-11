import { AzureFunction, Context } from '@azure/functions';
import { ICreateImmediatePdf } from '../types';
import * as apiClient from '../services/api-client';

const HandleGenerateImmediatePdfFunction: AzureFunction = async function (
  context: Context,
  message: any,
): Promise<void> {
  context.log('ServiceBus topic trigger function for generate immediate PDF for alert:', message.id);

  const pdf: ICreateImmediatePdf = {
    alertId: message.id,
  };

  try {
    await apiClient.generateImmediatePdf(pdf);
    // @TODO: Send to Print topic
  } catch (e) {
    context.log('[ERROR] Unable to generate PDF.', e.message);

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
      context.log('[ERROR] Unable to log exception.');
    }

    throw e;
  }
};

export default HandleGenerateImmediatePdfFunction;
