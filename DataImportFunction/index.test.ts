import { Context } from '@azure/functions';
import dataImporter from './index';
import * as serviceBus from '../utils/service-bus/serviceBus';
import * as parseResults from './utils/parse-results';
import * as apiOrds from '../services/api-ords';
import * as utils from '../utils/dates';
import { ResultDataDTO } from '../types';

describe('RR Data Import function', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  const mockApi = {
    getImportStartDateTime: jest.spyOn(utils, 'getImportStartDateTime').mockResolvedValue('2020-01-01T12:00:00.000Z'),
  };

  const busSpy = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
  process.env.CORRECTED_RESULT_TOPIC = 'sbt-corrected-result';

  it('should send corrected results to appropriate topic', async () => {
    // given
    busSpy.mockReset();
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

    expect(mockApi.getImportStartDateTime).toHaveBeenCalled();
    expect(busSpy).toHaveBeenCalledWith('sbt-corrected-result', [
      {
        requisitionId: 'REQ-54321',
        patientId: 'PAT-234',
        accessionNumber: 'ACC-123',
        orderTestCode: '124',
        testCategory: 'CHEM',
        resultTestCode: '124',
        resultStatus: 'C',
      },
    ] as ResultDataDTO[]);

    expect(busSpy).toHaveBeenCalledWith('sbt-corrected-result', [
      {
        requisitionId: 'REQ-54321',
        patientId: 'PAT-2134',
        accessionNumber: 'ACC-456',
        orderTestCode: '125',
        testCategory: 'CHEM',
        resultTestCode: '125',
        resultStatus: 'C',
      },
    ] as ResultDataDTO[]);
  });
});
