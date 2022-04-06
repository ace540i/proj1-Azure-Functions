import { Context } from '@azure/functions';
import moment from 'moment-timezone';
import * as apiOrds from '../services/api-ords';
import { ResultDataDTO, IHubDataImportParamDTO } from '../types';
import * as utils from '../utils/dates';

import * as parseResults from './utils/parse-results';
/*
 * need to be instancied before  importing tested functions
 * due to the creation of functions module scoped servicebus buffer instance
 */
/* eslint-disable */
import { getServiceBusBufferMock } from '../test-data/utils/service-bus';
const serviceBusBufferInstance = getServiceBusBufferMock();
import dataImporter from './index';
/* eslint-enable */
jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});
/*
jest.mock('moment-timezone', () => {
  return (input) => {
    const currentTime = '2020-01-10T15:02:37.123-04:00';
    const param = input ? input : currentTime;
    return jest.requireActual('moment-timezone')(param);
  };
});
*/
describe('RR Data Import function', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  //
  const hubParams: IHubDataImportParamDTO = {
    importDataType: 'AlertCall',
    sourceLastUpdatedDate: moment
      .utc()
      .subtract(4 * 60 + 20, 'minutes')
      .toISOString(),
    offSetLastUpdatedDate: moment
      .utc()
      .subtract(4 * 60 + 20, 'minutes')
      .toISOString(),
    lastOffSet: 0,
  };
  const mockApi = {
    getImportHubParams: jest.spyOn(utils, 'getImportHubParams').mockResolvedValue(hubParams),
  };

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
  process.env.CORRECTED_RESULT_TOPIC = 'sbt-corrected-result';

  it('should send corrected results to appropriate topic', async () => {
    // given
    serviceBusBufferInstance.sendBatchToServiceBusTopic.mockReset();
    const mock: any = {
      get: () => Promise.resolve({ data: { items: [], hasMore: false } }),
    };
    jest.spyOn(apiOrds, 'getAxiosInstance').mockReturnValue(mock);
    jest.spyOn(parseResults, 'parseResults').mockResolvedValue({
      canceledTests: [],
      eligibleTests: [],
      nonEligibleTests: [],
      specimenConditions: [],
      correctedResults: [
        {
          requisitionId: 'REQ-54321',
          patientId: 'PAT-234',
          accessionNumber: 'ACC-123',
          orderTestCode: '124',
          testCategory: 'CHEM',
          resultTestCode: '124',
          resultStatus: 'C',
        },
        {
          requisitionId: 'REQ-54321',
          patientId: 'PAT-2134',
          accessionNumber: 'ACC-456',
          orderTestCode: '125',
          testCategory: 'CHEM',
          resultTestCode: '125',
          resultStatus: 'C',
        },
      ] as ResultDataDTO[],
    });

    // when
    await dataImporter(context);

    // then

    expect(mockApi.getImportHubParams).toHaveBeenCalled();
    expect(serviceBusBufferInstance.sendBatchToServiceBusTopic).toHaveBeenCalledWith('sbt-corrected-result', [
      [
        {
          requisitionId: 'REQ-54321',
          patientId: 'PAT-234',
          accessionNumber: 'ACC-123',
          orderTestCode: '124',
          testCategory: 'CHEM',
          resultTestCode: '124',
          resultStatus: 'C',
        },
      ],
      [
        {
          requisitionId: 'REQ-54321',
          patientId: 'PAT-2134',
          accessionNumber: 'ACC-456',
          orderTestCode: '125',
          testCategory: 'CHEM',
          resultTestCode: '125',
          resultStatus: 'C',
        },
      ],
    ]);

    //since default invocation limit is set to 5000 it can repeat the calls for 5 times
    expect(serviceBusBufferInstance.execute).toHaveBeenCalledTimes(5);
  });
});
