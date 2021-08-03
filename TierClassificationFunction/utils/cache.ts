import { Context } from '@azure/functions';
import { AxiosAdapter, AxiosResponse } from 'axios';
import httpAdapter from 'axios/lib/adapters/http';
import buildURL from 'axios/lib/helpers/buildURL';
import NodeCache from 'node-cache';
import { FacilityTypeEnum, IClassificationRule } from '../types';
import { SpectraOpeningHours } from './callback-time/get-spectra-operating-hours';
export const cache = new NodeCache({
  stdTTL: 3600,
  useClones: true,
});

export interface RuleCacheParameters {
  facilityType: FacilityTypeEnum;
  patientType: number;
  orderTestCode: string;
  codeType: string;
}

export interface ITierClassificationCacheManager {
  loadCacheData(context?: Context, key?: number): Promise<void>;
  getCachedOperatingHours(): SpectraOpeningHours | null;
  getCachedExceptionRules(parameters: RuleCacheParameters): IClassificationRule[] | null;
  getCachedClassificationRules(parameters: RuleCacheParameters): IClassificationRule[] | null;
}

const promiseMap: { [key: string]: any } = {};
export const cacheAndReuseAdapter: AxiosAdapter = (config) => {
  const url = buildURL(config.url, config.params);
  const cachedValue = cache.get<any>(url);
  // first return the response from the case
  if (cachedValue) return Promise.resolve(cachedValue);
  // then if another request is pending for the same url reuse the promise
  if (promiseMap[url]) {
    return promiseMap[url];
  }
  // else, perform and cache the response
  const urlPromise = Promise.resolve(
    (httpAdapter(config) as Promise<AxiosResponse<any>>).then((response) => {
      const { data, status, headers, statusText } = response;
      if (response.status >= 200 && response.status < 300) {
        // cannot caches the response by itself because it contains non cachable types
        cache.set(url, { data, status, headers, statusText });
      }
      return response;
    }),
  ) // wrap axios in a promise because axios does not use Promise constructor but a thenable
    .finally(() => {
      delete promiseMap[url];
    });
  promiseMap[url] = urlPromise;
  return urlPromise as Promise<any>;
};
