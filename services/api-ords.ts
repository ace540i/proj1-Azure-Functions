import axios, { AxiosInstance } from 'axios';
import moment from 'moment-timezone';
import https from 'https';
import { Context } from '@azure/functions';
import { camelCase, map, mapKeys, flatten } from 'lodash';
import { ORDSResponse } from '../types';

export const fetchNewItemsFromRepository = async <T>(
  subRoute: string,
  fromTime: string | undefined,
  context: Context,
): Promise<T[]> => {
  try {
    context.log.info('Starting ORDS fetch at:', moment().format('M/D/YYYY hh:mm:ssA'));
    const items = await getAllPages(subRoute, fromTime);
    const list = map(items, (item) => {
      return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
    });
    context.log.info('Finished ORDS fetch at:', moment().format('M/D/YYYY hh:mm:ssA'));
    context.log.info(`Fetched ${items.length} number of records:`);

    return list as T[];
  } catch (e) {
    throw new Error(`ORDS Error for ${subRoute}: ${e.message}`);
  }
};

const getAxiosInstance = () => {
  // Headers used by default by postman that slightly increase the performance
  const headers: Record<string, string> = {
    'Accept-Encoding': 'gzip, deflate, br',
    'Content-Encoding': 'gzip',
    'Transfer-Encoding': 'chunked',
  };

  const auth = {
    username: process.env.ORDS_USERNAME,
    password: process.env.ORDS_PASSWORD,
  };

  let instance: AxiosInstance;

  const allowSelfSignedCertificate = [false, 'false'].includes(process.env.ORDS_VERIFY_CERTIFICATE);
  if (allowSelfSignedCertificate) {
    // TODO: IMPORTANT !!
    // The lines below disable the https certificate verification
    // disable this for prod by setting `ORDS_VERIFY_CERTIFICATE` to `true`
    instance = axios.create({
      httpsAgent: new https.Agent({
        rejectUnauthorized: false,
      }),
      auth,
      headers,
    });
  } else {
    instance = axios.create({
      auth,
      headers,
    });
  }
  return instance;
};

const getAllPages = async (subRoute: string, fromTime?: string) => {
  const axiosInstance = getAxiosInstance();
  const params = {
    startDate: fromTime || undefined,
  };

  let response: { data: ORDSResponse };
  const items = [];
  const limit = 1000;
  let offset = 0;
  let url = '';
  do {
    url = `${process.env.ORDS_BASE_URL}/${subRoute}?limit=${limit}&offset=${offset}`;
    response = await axiosInstance.get(url, { params });
    items.push(response.data.items);
    offset += limit;
  } while (response.data.hasMore);

  return flatten(items);
};
