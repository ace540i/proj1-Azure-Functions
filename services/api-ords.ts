import axios, { AxiosInstance } from 'axios';
import moment from 'moment-timezone';
import https from 'https';
import qs from 'querystring';
import { Context } from '@azure/functions';
import { camelCase, map, mapKeys, Dictionary, orderBy } from 'lodash';
import { HubDataImportParamsEnum, IHubDataImportParamDTO, ORDSResponse } from '../types';
import { patchHubDataImportParamLastUpdatedDate } from './api-client';
import { getDateTimeISO } from '../utils/dates';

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
  hubDataImportParams?: IHubDataImportParamDTO;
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

const alertCallDateIncrement: number = process.env.ORDS_AC_DATE_INC_MIN ? +process.env.ORDS_AC_DATE_INC_MIN : 60;

const getAllItems = async <T extends Dictionary<any>>(params: FetchParams<T>, context: Context): Promise<T[]> => {
  const { subRoute, callback, queryParams, hubDataImportParams, itemCountLimit } = params;
  const axiosInstance = getAxiosInstance();
  let finalList: T[] = [];
  const limit = 1000;
  const offsetLimit = itemCountLimit ?? 10000;
  //offset used for the first ORDS query in the fn invocation
  let offset = getInitialOffSet(hubDataImportParams);
  let iterationByTime = 0;
  let checkForMoreAlerts = false;
  //Track overall itemCount limit for function invocation
  let itemCount = 0;

  let url = '';
  let response: { data: ORDSResponse };
  context.log.info(`invocationLimit : ${offsetLimit}... offset: ${offset}`);
  let newQueryParams = queryParams ?? getQueryParams(hubDataImportParams, context, iterationByTime);
  //only update after initial offset and start date are set.
  await updateOffSetDate(hubDataImportParams, context);
  do {
    const q = newQueryParams ? `&${qs.stringify({ q: newQueryParams })}` : '';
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

    offset = items.length > 0 ? offset + items.length : offset;
    itemCount = itemCount + items.length;
    finalList = [...finalList, ...items];

    //update HubParams table after every fetch from source DB
    if (hubDataImportParams && hubDataImportParams.importDataType && finalList.length > 0) {
      const [latestResult] = orderBy(finalList, ['lastUpdatedDate'], ['desc']);
      const countLatestResultItems = finalList.filter(
        (lastItem) => lastItem.lastUpdatedDate === latestResult.lastUpdatedDate,
      ).length;

      const newLastOffSet =
        latestResult.lastUpdatedDate === hubDataImportParams.offSetLastUpdatedDate ? offset : countLatestResultItems;

      context.log.info(
        `Updating last updated time value in HubDataImportParams ${latestResult.lastUpdatedDate} newLastOffSet: ${newLastOffSet} offset: ${offset} for data type ${hubDataImportParams.importDataType}`,
      );
      const newHubParams: IHubDataImportParamDTO = {
        ...hubDataImportParams,
        sourceLastUpdatedDate: latestResult.lastUpdatedDate,
        lastOffSet: newLastOffSet,
      };
      await patchHubDataImportParamLastUpdatedDate(newHubParams);
    }
    //if there are no more records with current filters
    // then check if it can extend the time window to look for more records
    if (!response.data.hasMore && hubDataImportParams) {
      iterationByTime++;
      checkForMoreAlerts = shouldCheckForMoreAlerts(hubDataImportParams, context, iterationByTime);
      if (checkForMoreAlerts) {
        newQueryParams = checkForMoreAlerts ? getQueryParams(hubDataImportParams, context, iterationByTime) : '';
        offset = 0; //reset the offset to 0 to start fresh ORDS queries with new date/time range
      }
    }
    context.log.info(`itemCount, ${itemCount}, itemCount - offsetLimit:, ${itemCount - offsetLimit}`);
  } while (itemCount - offsetLimit < 0 && (response.data.hasMore || checkForMoreAlerts));

  return finalList;
};

/**
 * when source date is most recent then the offset date then update the offset date so it can be persisted in DB
 * @param hubDataImportParams
 * @param context
 * @param iteration
 */
const updateOffSetDate = async (hubDataImportParams: IHubDataImportParamDTO, context): Promise<void> => {
  if (
    hubDataImportParams &&
    moment(hubDataImportParams.sourceLastUpdatedDate).isAfter(moment(hubDataImportParams.offSetLastUpdatedDate))
  ) {
    context.log.info(
      'Updating offset date to source date: ',
      hubDataImportParams.offSetLastUpdatedDate,
      hubDataImportParams.sourceLastUpdatedDate,
    );
    hubDataImportParams.offSetLastUpdatedDate = hubDataImportParams.sourceLastUpdatedDate;
    hubDataImportParams.lastOffSet = 0; //reset the offset to start fresh from new source date as offset date
    await patchHubDataImportParamLastUpdatedDate(hubDataImportParams);
  }
};

/**
 * For AlertCall check if by adding increments of 10 minutes falls before current time
 * @param hubDataImportParams
 * @param context
 * @param iteration
 */
const shouldCheckForMoreAlerts = (
  hubDataImportParams: IHubDataImportParamDTO,
  context: Context,
  iteration: number,
): boolean => {
  return !hubDataImportParams || hubDataImportParams.importDataType !== HubDataImportParamsEnum.AlertCall
    ? false
    : moment(getAlertCallStartDate(hubDataImportParams, context))
        .add(iteration * alertCallDateIncrement, 'minutes')
        .isBefore(moment.utc());
};

/**
 * when source date is most recent then the offset date then start with fresh offset otherwise use the lastoffset from previous invocation.
 * @param hubDataImportParams
 * @param context
 */
const getInitialOffSet = (hubDataImportParams: IHubDataImportParamDTO): number => {
  return !hubDataImportParams ||
    (hubDataImportParams &&
      moment(hubDataImportParams.sourceLastUpdatedDate).isAfter(moment(hubDataImportParams.offSetLastUpdatedDate)))
    ? 0
    : hubDataImportParams.lastOffSet;
};

/**
 * If source date is most recent than offset date then use the source date as the offset date.
 * 1. when the invocation starts with an offset date and the invocation finished with the same source last date then use the following for start date and offset,
 * 1.1 start date = OffSetDate
 * 1.2 offset = lastOffSet (where it was left of in the previous invocation)
 * 2. when the invocation starts with an offset date and the invocation finished with a different source last date then use the following for start date and offset,
 * 2.1 start date = source last date processed by previous invocation
 * 2.2 offset = 0 (start with fresh offset as it's going to start with new offset date than the earlier invocation )
 * @param hubDataImportParams
 * @param context
 */
const getAlertCallStartDate = (hubDataImportParams: IHubDataImportParamDTO, context: Context): string => {
  const userDefinedStartTime =
    context.bindingData && context.bindingData.myTimer ? getDateTimeISO(context.bindingData.myTimer) : null;
  let offSetDate = hubDataImportParams.offSetLastUpdatedDate;
  if (
    hubDataImportParams.sourceLastUpdatedDate &&
    moment(hubDataImportParams.sourceLastUpdatedDate).isAfter(moment(hubDataImportParams.offSetLastUpdatedDate))
  ) {
    offSetDate = hubDataImportParams.sourceLastUpdatedDate;
  }
  return userDefinedStartTime || offSetDate;
};

const getQueryParams = (hubDataImportParams: IHubDataImportParamDTO, context: Context, iteration: number): string => {
  if (!hubDataImportParams) {
    return undefined;
  }
  let queryParams = '';
  if (hubDataImportParams.importDataType === HubDataImportParamsEnum.AlertCall) {
    const startDate = getAlertCallStartDate(hubDataImportParams, context);
    const newStartDate = moment(startDate)
      .add(iteration * alertCallDateIncrement, 'minutes')
      .isAfter(moment.utc())
      ? moment.utc()
      : moment(startDate).add(iteration * alertCallDateIncrement, 'minutes');
    const endDate = moment(startDate)
      .add((iteration + 1) * alertCallDateIncrement, 'minutes')
      .isAfter(moment.utc())
      ? moment.utc()
      : moment(startDate).add((iteration + 1) * alertCallDateIncrement, 'minutes');
    //
    queryParams = JSON.stringify({
      last_updated_date: {
        $between: [
          {
            $date: newStartDate,
          },
          {
            $date: endDate,
          },
        ],
      },
      $orderby: {
        last_updated_date: 'ASC',
      },
    });
    context.log.info('-------NEW end date: ', endDate);
  } else if (hubDataImportParams.importDataType === HubDataImportParamsEnum.Cancellations) {
    queryParams = JSON.stringify({
      queue_name: { $eq: 'RPT' },
      last_updated_date: { $gte: { $date: hubDataImportParams.sourceLastUpdatedDate } },
    });
  } else if (hubDataImportParams.importDataType === HubDataImportParamsEnum.ProblemLog) {
    queryParams = JSON.stringify({
      last_updated_date: { $gte: { $date: hubDataImportParams.sourceLastUpdatedDate } },
    });
  }

  return queryParams;
};
