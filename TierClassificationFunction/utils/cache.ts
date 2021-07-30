import NodeCache from 'node-cache';
import httpAdapter from 'axios/lib/adapters/http';
import buildURL from 'axios/lib/helpers/buildUrl';
import { AxiosAdapter, AxiosResponse } from 'axios';
export const cache = new NodeCache({
  stdTTL: 3600,
  useClones: true,
});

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
  const urlPromise = (httpAdapter(config) as Promise<AxiosResponse<any>>)
    .then((response) => {
      const { data, status, headers, statusText } = response;
      if (response.status >= 200 && response.status < 300) {
        // cannot caches the response by itself because it contains non cachable types
        cache.set(url, { data, status, headers, statusText });
      }
      return response;
    })
    .finally(() => {
      delete promiseMap[url];
    });
  promiseMap[url] = urlPromise;
  return urlPromise as Promise<any>;
};
