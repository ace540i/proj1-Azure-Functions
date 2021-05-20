import axios from 'axios';
import { camelCase, map, mapKeys, flatten } from 'lodash';
import { getCurrentTimeUTC } from '../DataImportFunction/utils';
import { ORDSResponse } from '../types/ORDSResponse';

export const fetchNewItemsFromRepository = async <T>(subRoute: string, fromTime?: string): Promise<T[]> => {
  try {
    const items = await getAllPages(subRoute, fromTime);
    const list = map(items, (item) => {
      return mapKeys(item, (value, key) => camelCase(key.toLowerCase()));
    });

    return list as T[];
  } catch (e) {
    throw new Error(`ORDS Error for ${subRoute}: ${e.message}`);
  }
};

export const getAllPages = async (subRoute: string, fromTime?: string) => {
  const config = {
    params: {
      startDate: fromTime || undefined,
      endDate: fromTime ? getCurrentTimeUTC() : undefined,
    },
    auth: {
      username: process.env.ORDS_USERNAME,
      password: process.env.ORDS_PASSWORD,
    }
  };

  let response: { data: ORDSResponse };
  const items = [];
  const limit = 1000;
  let offset = 0;
  let url = '';
  do {
    url = `${process.env.ORDS_BASE_URL}/${subRoute}?limit=${limit}&offset=${offset}`;
    response = await axios.get(url, config);
    items.push(response.data.items);
    offset += limit;
  } while (response.data.hasMore)

  return flatten(items);
}
