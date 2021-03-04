import request from 'request';
import { createClientAsync, BasicAuthSecurity, Client } from 'soap';

const soapUrl = process.env.AVAYA_SOAP_URL;
const username = process.env.AVAYA_USERNAME;
const password = process.env.AVAYA_PASSWORD;

const soapRequest = request.defaults({
  strictSSL: false,
});

export const getClient = async (): Promise<Client> => {
  try {
    const client = await createClientAsync(soapUrl, {
      request: soapRequest,
    });

    client.setSecurity(new BasicAuthSecurity(username, password));

    return client;
  } catch (e) {
    console.error('Error creating Avaya client', e);
    throw e;
  }
};
