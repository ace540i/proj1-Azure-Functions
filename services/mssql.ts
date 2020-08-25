import { ConnectionPool } from 'mssql';

export const getClient = async (): Promise<ConnectionPool | null> => {
  try {
    return await new ConnectionPool(process.env.PLAC_DB_CONNECTION_STRING).connect();
  } catch (e) {
    console.error('[CLIENT_MSSQL]', e);
    return null;
  }
};
