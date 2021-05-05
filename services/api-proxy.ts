import axios from 'axios';
import { camelCase, map, mapKeys } from 'lodash';
import { getCurrentTimeUTC } from '../DataImportFunction/utils';

export const fetchNewItemsFromRepository = async <T>(subRoute: string, fromTime?: string): Promise<T[]> => {
  try {
    const { data } = await axios.get(`${process.env.PLAC_PROXY_BASEURL}/${subRoute}`, {
      params: {
        startDate: fromTime || undefined,
        endDate: fromTime ? getCurrentTimeUTC() : undefined,
      },
      headers: {
        AUTH_API_KEY: process.env.PLAC_PROXY_AUTH_KEY,
      },
    });

    const list = map(data, (item) => {
      return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
    });

    return list as T[];
  } catch (e) {
    throw new Error(`Hub Proxy for ${subRoute} Error: ${e.message}`);
  }
};
