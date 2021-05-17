import axios from 'axios';
import { camelCase, map, mapKeys } from 'lodash';
import { getCurrentTimeUTC } from '../DataImportFunction/utils';

export const fetchNewItemsFromRepository = async <T>(subRoute: string, fromTime?: string): Promise<T[]> => {
  try {
    const { data } = await axios.get(`${process.env.ORDS_BASE_URL}/${subRoute}`, {
      params: {
        startDate: fromTime || undefined,
        endDate: fromTime ? getCurrentTimeUTC() : undefined,
      },
      auth: {
        username: process.env.ORDS_USERNAME,
        password: process.env.ORDS_PASSWORD,
      },
    });

    const list = map(data, (item) => {
      return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
    });

    return list as T[];
  } catch (e) {
    throw new Error(`ORDS Error for ${subRoute}: ${e.message}`);
  }
};
