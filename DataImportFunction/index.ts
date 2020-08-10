import { AzureFunction, Context } from '@azure/functions';
import { getClient, mapResults } from './services/oracle';
import { getLastRunTimeUTC } from './utils';
import { IACTestResult, ResultDataDTO } from '../types';
import { sendToServiceBusTopic } from '../utils/serviceBus';

const fetchNewItemsFromResultRepository = async (fromTime: string): Promise<ResultDataDTO[]> => {
  const oracleClient = await getClient();
  const queryResult = await oracleClient.execute(
    `SELECT * FROM RESULT_REPUSER.NSRC_ALERT_CALL WHERE LAST_UPDATE_TIME >= TO_DATE('${fromTime}', 'YYYY-MM-DD HH24:MI:SS') AND ETL IS NULL ORDER BY LAST_UPDATE_TIME ASC`,
  );

  return mapResults<ResultDataDTO>(queryResult);
};

const dataImporter: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function DataImport at:', timeStamp);

  const lastRunTime = myTimer && myTimer.scheduleStatus ? myTimer.scheduleStatus.last : null;
  const lastRunTimeInUTC = getLastRunTimeUTC(lastRunTime);

  // First step: get last updated items from RR oracle DB
  context.log('Fetching items updated after: ', lastRunTimeInUTC);
  const results = await fetchNewItemsFromResultRepository(lastRunTimeInUTC);

  context.log('Results Fetched from RR:', results);

  // TODO: step 2 : group micro tests together

  // TODO: step 3 : apply rules to ignore or load tests

  // TODO: step 4 : send all tests that passed filters to Azure Service Bus

  // For now, we are just sending fake data in order to test the Service Bus

  const item: IACTestResult = {
    accessionNumber: '123Q34TTY',
    parentId: '',
    compoundTestCode: 'AAA',
    requisitionId: 12,
    setId: 1,
  };

  sendToServiceBusTopic(process.env.TIER_CLASSIFICATION_TOPIC, item);
};

export default dataImporter;
