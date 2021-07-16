import { trimEnd } from 'lodash';
import axios from 'axios';
import { ICorpPhysicianDTO } from '../types';

const baseUrl = trimEnd(process.env.CORP_BASE_URL, '/');

const httpClient = axios.create({
  baseURL: baseUrl,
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
