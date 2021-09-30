import { trimEnd } from 'lodash';
import axios from 'axios';
import { Agent as HttpsAgent } from 'https';
import { ICorpPhysicianDTO } from '../types';

const baseUrl = trimEnd(process.env.CORP_BASE_URL, '/');

/*
 * limit the number of http connections created (avoid repeting long process)
 * creationg a pool of connection (5 max per host per client)
 */
const pooledAgentOptions = {
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 5,
  maxFreeSockets: 2,
};

const httpsAgent = new HttpsAgent(pooledAgentOptions);

const httpClient = axios.create({
  baseURL: baseUrl,
  httpsAgent,
});

httpClient.defaults.headers.common['Content-Type'] = 'application/x-www-form-urlencoded';

httpClient.interceptors.request.use(
  async (request) => {
    request.headers['Authorization'] = `Bearer ${process.env.CORP_BEARER_TOKEN}`;

    return request;
  },
  (error) => Promise.reject(error),
);

export const getProvidersByNpi = async (npi: string): Promise<{ providers: ICorpPhysicianDTO[] }> => {
  try {
    const { data } = await httpClient.get<{ providers: ICorpPhysicianDTO[] }>(
      `prwdsdetails/1.0/prvdrws/srvc/providerList/${npi}?type=npi`,
    );
    return data;
  } catch (e) {
    throw new Error(`CORP API Error: ${e.message}`);
  }
};
