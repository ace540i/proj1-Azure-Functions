import { AzureFunction, Context } from '@azure/functions';
import { toLower, partition } from 'lodash';
import { CanceledTestMessage } from './types';
import { discardResultData, isCancellationReasonReportable, loadResultData } from './utils/functions';
import { isTestCodeExcluded } from '../HandleCorrectedResult/utils/exclusions';

const handleCanceledTest: AzureFunction = async function (
  context: Context,
  message: CanceledTestMessage,
): Promise<void> {
  context.log.info('ServiceBus topic trigger HandleCanceledTestFunction', message);

  const { resultData } = message;

  if (isTestCodeExcluded(resultData)) {
    await discardResultData('Test code of canceled test is in ignore list.', resultData);
    return;
  }

  const orderControlReason = resultData[0].orderControlReason || '';
  const resultComment = resultData[0].resultComment || '';
  const isStraightCancellation = resultData[0].resultStatus === 'X';
  const regexContainReleaseDate = /(The released value of)(.*?)(was canceled on)/i;

  if (
    isCancellationReasonReportable(orderControlReason) &&
    !toLower(orderControlReason).includes('test(s) canceled per facility')
  ) {
    // partition result data for covid (resultTestCode = `RZ83`) and non-covid results
    const [covidResults, regularResults] = partition(resultData, (result) => result.resultTestCode === 'RZ83');

    if (covidResults.length > 0) {
      await loadResultData(context, covidResults);
    }

    const validRegularResults = regularResults.filter((value) => regexContainReleaseDate.test(value.resultComment));

    if (
      validRegularResults.length > 0 &&
      !isStraightCancellation &&
      !toLower(orderControlReason).includes('canceled by client')
    ) {
      await loadResultData(context, validRegularResults);
      return;
    }
  }

  await discardResultData('Cancelled test', resultData);
};

export default handleCanceledTest;
