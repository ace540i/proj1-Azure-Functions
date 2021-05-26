import axios, { AxiosInstance } from 'axios';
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
    const items = await getAllPages(context, subRoute, fromTime);
    const list = map(items, (item) => {
      return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
    });

    return list as T[];
  } catch (e) {
    throw new Error(`ORDS Error for ${subRoute}: ${e.message}`);
  }
};

const getAxiosInstance = () => {
  // Headers used by defualt by postman that slightly increase the performance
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

const getAllPages = async (context: Context, subRoute: string, fromTime?: string) => {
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
    context.log.info('Fetching items from ORDS with offset: ', offset);
    url = `${process.env.ORDS_BASE_URL}/${subRoute}?limit=${limit}&offset=${offset}`;
    response = await axiosInstance.get(url, { params });
    items.push(response.data.items);
    offset += limit;
    context.log.info('Populating items with count of: ', items.length);
    context.log.info('hasMore?: ', response.data.hasMore);
  } while (response.data.hasMore);

  return flatten(items);
};
