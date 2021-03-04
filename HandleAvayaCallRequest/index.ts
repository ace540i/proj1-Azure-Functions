import { AzureFunction, Context } from '@azure/functions';
import { MakeCallMessageBody } from './types';
import { getClient } from './avaya-client';

const handleCallRequest: AzureFunction = async function (
  context: Context,
  request: MakeCallMessageBody,
): Promise<void> {
  context.log('Received a call request ', JSON.stringify(request));

  try {
    const client = await getClient();

    await client.makeCallAsync({
      originatingExtension: request.callerExtension,
      destinationNumber: request.destinationNumber,
    });

    context.log.info(`Make call, from extension ${request.callerExtension} to ${request.destinationNumber}`);
  } catch (e) {
    context.log.error('Error while making call.');
    context.log.error(e);
  }
};

export default handleCallRequest;
