import { AzureFunction, Context } from '@azure/functions';
import { MakeCallMessageBody } from './utils/types';

const handleCallRequest: AzureFunction = async function (context: Context, mySbMsg: any): Promise<void> {
  context.log('Received a call request ', JSON.stringify(mySbMsg));

  const message = mySbMsg as MakeCallMessageBody;

  try {
    context.log.info(`Make call, from extension ${message.callerExtension} to ${message.destinationNumber}`);
  } catch (e) {
    context.log.error('Error while making call.');
    context.log.error(e);

    throw e;
  }
};

export default handleCallRequest;
