import axios, { AxiosInstance } from 'axios';
import moment from 'moment-timezone';
import https from 'https';
import qs from 'querystring';
import { Context } from '@azure/functions';
import { camelCase, map, mapKeys, flatten } from 'lodash';
import { ORDSResponse } from '../types';

/**
 * @interface FetchParams
 * @prop {string?} queryParams - Must be a stringified JSON Object
 */
export interface FetchParams {
  subRoute: string;
  fromTime?: string;
  queryParams?: string;
  context: Context;
}

export const fetchNewItemsFromRepository = async <T>(params: FetchParams): Promise<T[]> => {
  const { subRoute, context } = params;
  try {
    context.log.info('Starting ORDS fetch at:', moment().format('M/D/YYYY hh:mm:ssA'));
    const items = await getAllPages(params);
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

const getAllPages = async (params: FetchParams) => {
  const { context, subRoute, fromTime, queryParams } = params;
  const axiosInstance = getAxiosInstance();
  const items = [];
  const limit = 1000;
  const q = queryParams ? `&${qs.stringify({ q: queryParams })}` : '';
  let offset = 0;
  let url = '';
  let response: { data: ORDSResponse };
  do {
    url = `${process.env.ORDS_BASE_URL}/${subRoute}?limit=${limit}&offset=${offset}${q}`;
    response = await axiosInstance.get(url, {
      params: {
        startDate: fromTime,
      }
    });
    items.push(response.data.items);
    offset += limit;
  } while (response.data.hasMore);

  return flatten(items);
};
