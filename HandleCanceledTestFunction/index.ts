import { AzureFunction, Context } from '@azure/functions';
import { toLower } from 'lodash';
import { CanceledTestMessage } from './types';
import { discardResultData, isCancellationReasonReportable, loadResultData } from './utils/functions';
import { isTestCodeExcluded } from '../HandleCorrectedResult/utils/exclusions';

const handleCanceledTest: AzureFunction = async function (
  context: Context,
  message: CanceledTestMessage,
): Promise<void> {
  context.log.info('ServiceBus topic trigger HandleCanceledTestFunction', message);

  const { resultData, type } = message;

  if (isTestCodeExcluded(resultData)) {
    await discardResultData('Test code of canceled test is in ignore list.', resultData);
    return;
  }

  const orderControlReason = resultData[0].orderControlReason || '';
  const isStraightCancellation = resultData[0].resultStatus === 'X';

  if (
    isCancellationReasonReportable(orderControlReason) &&
    !toLower(orderControlReason).includes('test(s) canceled per facility')
  ) {
    if (type === 'covid') {
      await loadResultData(context, resultData);
      return;
    }

    if (!isStraightCancellation && !toLower(orderControlReason).includes('canceled by client')) {
      await loadResultData(context, resultData);
      return;
    }
  }

  await discardResultData('Cancelled test', resultData);
};

export default handleCanceledTest;
