import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { getMessageLifecycleHandler } from '../utils/service-bus/serviceBus';
import { generateHCVReport } from '../utils/alerts';
const QUEUE = process.env.REPORT_HCV_QUEUE;
const messageLifecycleHandler = getMessageLifecycleHandler(QUEUE);
const HandleGenerateHCVReportFunction: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate HCV report');

  const queueMessages = await messageLifecycleHandler.getMessages();
  try {
    // messsages are HCV alerts
    const messages = queueMessages.map((message) => message.body);
    if (!queueMessages.length) {
      context.log.info('No queue messages for HCV report creation');
    }
    const alertIds: number[] = messages.map((message: { id: number; hlabFacilityNumber: string }) => message.id);
    const alertsToReportIds = await apiClient.getAlertsToReport(alertIds);
    const newMessages: { id: number; hlabFacilityNumber: string }[] = messages.filter((message) =>
      alertsToReportIds.includes(message.id),
    );
    await generateHCVReport(context, newMessages);
  } catch (e) {
    context.log.error('[ERROR] Unable to generate PDF.', e.message);
    await messageLifecycleHandler.tryRetry();
    try {
      await apiClient.logException({
        process: 'HandleGenerateHCVReportFunction',
        errorText: 'An exception occurred while generating HCV Report',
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

export default HandleGenerateHCVReportFunction;
