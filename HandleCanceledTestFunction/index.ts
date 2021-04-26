import { AzureFunction, Context } from '@azure/functions';
import { CanceledTestMessage } from './types';
import { getExistingAlert } from '../HandleCorrectedResult/utils/entities';
import { discardResultData, isCancellationReasonReportable, loadResultData } from './utils/functions';

const handleCanceledTest: AzureFunction = async function (
  context: Context,
  message: CanceledTestMessage,
): Promise<void> {
  context.log.info('ServiceBus topic trigger HandleCanceledTestFunction', message);

  const { resultData, type } = message;

  const orderControlReason = resultData[0].orderControlReason || '';
  const alert = await getExistingAlert(resultData[0]);

  if (type === 'covid') {
    if (
      !alert &&
      isCancellationReasonReportable(orderControlReason) &&
      orderControlReason !== 'Test(s) canceled per facility'
    ) {
      await loadResultData(context, resultData);
      return;
    } else if (
      alert &&
      isCancellationReasonReportable(orderControlReason) &&
      orderControlReason !== 'Test(s) canceled per facility'
    ) {
      await loadResultData(context, resultData);
      return;
    }
  } else if (
    alert &&
    isCancellationReasonReportable(orderControlReason) &&
    orderControlReason !== 'Test(s) canceled per facility' &&
    orderControlReason !== 'Canceled by Client'
  ) {
    await loadResultData(context, resultData);
    return;
  }

  await discardResultData('Cancelled test', resultData);
};

export default handleCanceledTest;
