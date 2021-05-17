import { Context } from '@azure/functions';
import dataImporter from './index';
import * as serviceBus from '../utils/serviceBus';
import * as parseResults from './utils/parse-results';
import * as apiProxy from '../services/api-proxy';
import { ResultDataDTO } from '../types';

describe('RR Data Import function', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  const busSpy = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);

  const parseResultSpy = jest.spyOn(parseResults, 'parseResults');

  const proxySpy = {
    fetchNewItemsFromRepository: jest.spyOn(apiProxy, 'fetchNewItemsFromRepository').mockResolvedValue([]),
  };

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
  process.env.CORRECTED_RESULT_TOPIC = 'sbt-corrected-result';

  it('should load only items where ETL is null', async () => {
    // given

    const req1 = {
      requisitionId: 'REQ-111',
      patientId: 'PAT-123',
      accessionNumber: 'ACC-123',
      orderTestCode: '124',
      testCategory: 'CHEM',
      resultTestCode: '124',
      orderTestName: 'Potassium',
      resultTestName: 'Potassium',
      textualResultFull: 'PENDING',
      hlabNumber: 'A100443',
      resultStatus: 'F',
    } as ResultDataDTO;

    const req2 = {
      requisitionId: 'REQ-222',
      patientId: 'PAT-123',
      accessionNumber: 'ACC-123',
      orderTestCode: '124',
      testCategory: 'CHEM',
      resultTestCode: '124',
      orderTestName: 'Potassium',
      resultTestName: 'Potassium',
      textualResultFull: 'PENDING',
      hlabNumber: 'A100443',
      resultStatus: 'X',
    } as ResultDataDTO;

    const req3 = {
      requisitionId: 'REQ-333',
      patientId: 'PAT-234',
      accessionNumber: 'ACC-123',
      orderTestCode: '124',
      testCategory: 'CHEM',
      resultTestCode: '124',
      orderTestName: 'Potassium',
      resultTestName: 'Potassium',
      textualResultFull: 'PENDING',
      hlabNumber: 'A100443',
      resultStatus: 'C',
    } as ResultDataDTO;

    const req4 = {
      requisitionId: 'REQ-333',
      patientId: 'PAT-234',
      accessionNumber: 'ACC-123',
      orderTestCode: '124',
      testCategory: 'CHEM',
      resultTestCode: '124',
      orderTestName: 'Potassium',
      resultTestName: 'Potassium',
      textualResultFull: 'PENDING',
      hlabNumber: 'A100443',
      resultStatus: 'F',
    } as ResultDataDTO;

    proxySpy.fetchNewItemsFromRepository.mockReset().mockResolvedValue([req1, req2, req3, req4]);

    // when
    await dataImporter(context);

    // then
    expect(parseResultSpy).toHaveBeenCalledTimes(1);

    expect(parseResultSpy).toHaveBeenCalledWith([req1, req2, req3], expect.anything());
  });

  it('should send corrected results to appropriate topic', async () => {
    // given

    busSpy.mockReset();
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
