import { AzureFunction, Context } from '@azure/functions';
import axios from 'axios';
import { MakeCallMessageBody } from './types';

const handleCallRequest: AzureFunction = async function (
  context: Context,
  message: MakeCallMessageBody,
): Promise<void> {
  context.log.info('Received a call request ', JSON.stringify(message));

  try {
    context.log.info(`Make call, from extension ${message.callerExtension} to ${message.destinationNumber}`);

    const { data } = await axios.post(
      `${process.env.PLAC_PROXY_BASEURL}/avaya/call`,
      {
        CallerExtension: message.callerExtension,
        DestinationNumber: message.destinationNumber,
      },
      {
        headers: {
          AUTH_API_KEY: process.env.PLAC_PROXY_AUTH_KEY,
        },
      },
    );

    context.log.verbose(`Received response from avaya endpoint: ${JSON.stringify(data)}`);
  } catch (e) {
    context.log.error('Error while making call.');
    context.log.error(e);

    throw e;
  }
};

export default handleCallRequest;
