import { Context } from '@azure/functions';
import dataImporter from './index';
import * as serviceBus from '../utils/serviceBus';
import * as parseResults from './utils/parse-results';
import * as apiProxy from '../services/api-proxy';

describe('RR Data Import function', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);

  const parseResultSpy = jest.spyOn(parseResults, 'parseResults');

  const proxySpy = {
    fetchNewItemsFromRepository: jest.spyOn(apiProxy, 'fetchNewItemsFromRepository').mockResolvedValue([]),
  };

  it('should load only items where ETL is null and Result_Status is F or C', async () => {
    // given

    const req1 = {
      requisitionId: 'REQ-111',
      patientId: 'PAT-123',
      accessionNo: 'ACC-123',
      compoundTestCode: '124',
      orderMethod: 'CHEM',
      testCode: '124',
      testName: 'Potassium',
      resultName: 'Potassium',
      textualNumericResult: 'PENDING',
      receivingFacility1: 'A100443',
      etl: null,
      resultStatus: 'F',
    };

    const req2 = {
      requisitionId: 'REQ-222',
      patientId: 'PAT-123',
      accessionNo: 'ACC-123',
      compoundTestCode: '124',
      orderMethod: 'CHEM',
      testCode: '124',
      testName: 'Potassium',
      resultName: 'Potassium',
      textualNumericResult: 'PENDING',
      receivingFacility1: 'A100443',
      etl: null,
      resultStatus: 'X',
    };

    const req3 = {
      requisitionId: 'REQ-333',
      patientId: 'PAT-234',
      accessionNo: 'ACC-123',
      compoundTestCode: '124',
      orderMethod: 'CHEM',
      testCode: '124',
      testName: 'Potassium',
      resultName: 'Potassium',
      textualNumericResult: 'PENDING',
      receivingFacility1: 'A100443',
      etl: null,
      resultStatus: 'C',
    };

    const req4 = {
      requisitionId: 'REQ-333',
      patientId: 'PAT-234',
      accessionNo: 'ACC-123',
      compoundTestCode: '124',
      orderMethod: 'CHEM',
      testCode: '124',
      testName: 'Potassium',
      resultName: 'Potassium',
      textualNumericResult: 'PENDING',
      receivingFacility1: 'A100443',
      etl: 'non null value',
      resultStatus: 'F',
    };

    proxySpy.fetchNewItemsFromRepository.mockReset().mockResolvedValue([req1, req2, req3, req4]);

    // when
    await dataImporter(context);

    // then
    expect(parseResultSpy).toHaveBeenCalledTimes(1);

    expect(parseResultSpy).toHaveBeenCalledWith([req1, req3], expect.anything());
  });
});
