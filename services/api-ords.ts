import axios, { AxiosInstance } from 'axios';
import moment from 'moment-timezone';
import https from 'https';
import qs from 'querystring';
import { Context } from '@azure/functions';
import { camelCase, map, mapKeys, Dictionary, orderBy } from 'lodash';
import { HubDataImportParamsEnum, ORDSResponse } from '../types';
import { patchHubDataImportParamLastUpdatedDate } from './api-client';

/**
 * @interface FetchParams
 * @prop {string?} queryParams - Must be a stringified JSON Object
 * @prop {object?} callback - Defines a callback function which is triggered on every ORDS iterations
 * @prop {enum?} hubDataImportParam - Defines the enum to be used in order to update the last_updated_date
 */
export interface FetchParams<T> {
  subRoute: string;
  context: Context;
  queryParams?: string;
  callback?: (items: T[], context: Context) => Promise<void>;
  importDataType?: HubDataImportParamsEnum;
  itemCountLimit?: number;
}

export const processNewItemsFromRepository = async <T>(params: FetchParams<T>): Promise<T[]> => {
  const { subRoute, context } = params;
  try {
    context.log.info('Starting ORDS fetch at:', moment().toISOString());
    const list = await getAllItems(params, context);
    context.log.info(`Fetched total of ${list.length} number of records`);
    context.log.info('Finished ORDS fetch at:', moment().format('M/D/YYYY hh:mm:ssA'));

    // still return the full list of items in case the `callback` object is not provided
    return list;
  } catch (e) {
    context.log.error({ ...e });
    throw new Error(`ORDS Error for ${subRoute}: ${e.message}`);
  }
};

export const getAxiosInstance = (): AxiosInstance => {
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
        keepAlive: true,
        keepAliveMsecs: 30000,
      }),
      auth,
      headers,
    });
  } else {
    instance = axios.create({
      httpsAgent: new https.Agent({
        rejectUnauthorized: true,
        keepAlive: true,
        keepAliveMsecs: 30000,
      }),
      auth,
      headers,
    });
  }
  return instance;
};

const getAllItems = async <T extends Dictionary<any>>(params: FetchParams<T>, context: Context): Promise<T[]> => {
  const { subRoute, callback, queryParams, importDataType, itemCountLimit } = params;
  const axiosInstance = getAxiosInstance();
  let finalList: T[] = [];
  const limit = 1000;
  const offsetLimit = itemCountLimit ?? -1;
  const q = queryParams ? `&${qs.stringify({ q: queryParams })}` : '';
  let offset = 0;

  let url = '';
  let response: { data: ORDSResponse };
  context.log.info(`invocationLimit : ${itemCountLimit}...`);
  do {
    url = `${process.env.ORDS_BASE_URL}/${subRoute}?limit=${limit}&offset=${offset}${q}`;
    context.log.info(`getting next set of records with url : ${url}...`);
    response = await axiosInstance.get(url);

    const items = map(response.data.items, (item) => {
      return mapKeys(item, (_, key) => camelCase(key.toLowerCase()));
    }) as T[];

    if (callback) {
      context.log.info(`Fetched ${items.length} number of records`);
      context.log.verbose(`Start import function callback`);
      await callback(items, context);
      context.log.verbose(`End import function callback`);
    }

    offset += limit;
    finalList = [...finalList, ...items];

    //update HubParams table after every fetch from source DB
    if (importDataType && finalList.length > 0) {
      const [latestResult] = orderBy(finalList, ['lastUpdatedDate'], ['desc']);

      context.log.info(
        `Updating last updated time value in HubDataImportParams ${latestResult.lastUpdatedDate} for data type ${importDataType}`,
      );
      await patchHubDataImportParamLastUpdatedDate(importDataType, {
        lastUpdatedDate: latestResult.lastUpdatedDate,
      });
    }
  } while (response.data.hasMore && offset - offsetLimit < 0);

  return finalList;
};
