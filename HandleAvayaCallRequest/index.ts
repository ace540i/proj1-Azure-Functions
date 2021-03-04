import { AzureFunction, Context } from '@azure/functions';
import { MakeCallMessageBody } from './utils/types';
import { getClient } from './utils/avaya-client';

const handleCallRequest: AzureFunction = async function (context: Context, mySbMsg: any): Promise<void> {
  context.log('Received a call request ', JSON.stringify(mySbMsg));

  const message = mySbMsg as MakeCallMessageBody;

  try {
    const client = await getClient();

    await client.makeCallAsync({
      originatingExtension: message.callerExtension,
      destinationNumber: message.destinationNumber,
    });

    context.log.info(`Make call, from extension ${message.callerExtension} to ${message.destinationNumber}`);
  } catch (e) {
    context.log.error('Error while making call.');
    context.log.error(e);

    throw e;
  }
};

export default handleCallRequest;
