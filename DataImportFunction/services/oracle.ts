import oracledb, { Result } from 'oracledb';
import { camelCase, map, zipObject } from 'lodash';

export const getClient = () => {
  return oracledb.getConnection({
    connectString: process.env.RR_DB_CONNECT_STRING,
    user: process.env.RR_DB_USER,
    password: process.env.RR_DB_PASSWORD,
  });
};

export const mapResults = <T extends Record<string, any> = Record<string, any>>(queryResult: Result<any>): T[] => {
  const columnNames = map(queryResult.metaData, (item) => camelCase(item.name));
  return map<any, T>(queryResult.rows, (row: Array<unknown>): T => zipObject(columnNames, row) as T);
};
