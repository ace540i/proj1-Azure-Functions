import { AzureFunction, Context } from '@azure/functions';
import { findExistingAlertForTestResult } from './utils/find-existing-alert';
import { ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';

const handleCanceledTest: AzureFunction = async function (context: Context, mySbMsg: any): Promise<void> {
  context.log('ServiceBus topic trigger HandleCanceledTestFunction', mySbMsg);

  const groupedCanceledTests: ResultDataDTO[] = mySbMsg as ResultDataDTO[];

  const alert = await findExistingAlertForTestResult(groupedCanceledTests[0]);

  if (alert) {
    // TODO
    context.log('[Alert IS FOUND]');
  } else {
    sendToServiceBusTopic(process.env.NON_ELIGIBLE_TEST_TOPIC, groupedCanceledTests);
  }
};

export default handleCanceledTest;
