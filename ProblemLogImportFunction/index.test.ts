import { Context } from '@azure/functions';
import { omit } from 'lodash';
import * as apiClient from '../services/api-client';
import * as apiOrds from '../services/api-ords';
import { IProblemHubDataDTO, IProblemTypeLookup, IProblemTypeLookupInfo } from '../types';
/*
 * need to be instancied before  importing tested functions
 * due to the creation of functions module scoped servicebus buffer instance
 */
/* eslint-disable */
const serviceBusBufferInstance = {
  sendToServiceBusTopic: jest.fn(),
  execute: jest.fn(),
};
import problemLogDataImporter from './index';
/* eslint-enable */
jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});
describe('Function: Problem Log Import', () => {
  const problemItem: IProblemHubDataDTO = {
    requisitionId: '03110XM',
    accessionNumber: '600300999',
    patientId: '8000011111',
    patientName: 'DOE, JOHN',
    modalityCode: 'HE',
    patientType: 'ES',
    problemTypeCode: 'DDOV',
    problemTypeName: 'Problem Name',
    orderTestCode: '200',
    orderTestName: 'Culture, Blood-2nd Set',
    testComment: 'NO',
    hlabFacilityNum: 'B121737',
    labLocation: 'E',
    problemTypeComment: 'Lavender',
    collectionDate: '2018-09-11T00:00:00',
    problemStartDate: '2018-09-11T14:12:27.000Z',
    enteredBy: 'Johanne Doe',
    lastUpdatedDate: '2020-11-13T01:00:00.000Z',
    labFk: 5,
    hmptQueueType: null,
    createdBy: 'test',
    createdDate: '2020-11-30T00:00:00.000Z',
    historicalComment: null,
    lastUpdatedBy: 'test',
    patientDob: null,
    problemLogDataPk: 54953,
    zom149: null,
    sessionId: 1234567,
    sourceLabSystem: 'HLAB',
  };

  const problemFromOrdsItem: Record<string, string | number | boolean> = {
    problem_log_data_pk: 54953,
    requisition_id: '03110XM',
    accession_number: '600300999',
    hlab_facility_num: 'B121737',
    collection_date: '2018-09-11T00:00:00',
    patient_id: '8000011111',
    patient_dob: null,
    patient_name: 'DOE, JOHN',
    patient_type: 'ES',
    modality_code: 'HE',
    order_test_code: '200',
    order_test_name: 'Culture, Blood-2nd Set',
    problem_type_code: 'DDOV',
    problem_type_name: 'Problem Name',
    problem_start_date: '2018-09-11T14:12:27.000Z',
    entered_by: 'Johanne Doe',
    problem_type_comment: 'Lavender',
    test_comment: 'NO',
    historical_comment: null,
    hmpt_queue_type: null,
    lab_fk: 5,
    lab_location: 'E',
    zom149: null,
    source_lab_system: 'HLAB',
    session_id: 1234567,
    created_date: '2020-11-30T00:00:00.000Z',
    created_by: 'test',
    last_updated_date: '2020-11-13T01:00:00.000Z',
    last_updated_by: 'test',
  };

  const lookup: IProblemTypeLookup = {
    id: 1,
    problemType: 3, // equal to DDOV
    problemTypeName: 'test',
    workflowType: 1,
    initialDepartment: 1,
    initialStatus: 1,
  };

  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  jest.mock('process');

  const spyApi = {
    fetchAllLookupItems: jest.spyOn(apiClient, 'fetchAllLookupItems'),
    getHubDataImportParamByType: jest.spyOn(apiClient, 'getHubDataImportParamByType'),
    patchHubDataImportParamLastUpdatedDate: jest.spyOn(apiClient, 'patchHubDataImportParamLastUpdatedDate'),
  };

  const spyOrds = {
    getAxiosInstance: jest.spyOn(apiOrds, 'getAxiosInstance'),
  };

  beforeEach(() => {
    spyApi.fetchAllLookupItems.mockReset();
    spyApi.getHubDataImportParamByType.mockReset();
    serviceBusBufferInstance.sendToServiceBusTopic.mockClear();
    serviceBusBufferInstance.execute.mockClear();
    spyOrds.getAxiosInstance.mockReset();
  });

  describe('If problem is eligible', () => {
    it('should send it to eligible service bus', async () => {
      // given
      process.env.ELIGIBLE_PROBLEM_TOPIC = 'sbt-eligible-problem';
      const mock: any = {
        get: () => Promise.resolve({ data: { items: [problemFromOrdsItem], hasMore: false } }),
      };
      spyOrds.getAxiosInstance.mockReturnValue(mock);
      spyApi.fetchAllLookupItems.mockResolvedValue([lookup]);
      spyApi.getHubDataImportParamByType.mockResolvedValue(null);
      spyApi.patchHubDataImportParamLastUpdatedDate.mockResolvedValue(null);
      const lookupItem: IProblemTypeLookupInfo = omit(lookup, 'id', 'problemType', 'problemTypeName');

      const payload = {
        input: '9/10/2020',
      };

      // when
      await problemLogDataImporter(context, payload);

      // then
      expect(spyOrds.getAxiosInstance).toHaveBeenCalledTimes(1);
      expect(spyApi.fetchAllLookupItems).toHaveBeenCalledTimes(1);
      expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-eligible-problem', {
        problemItem,
        lookupItem,
      });
      expect(serviceBusBufferInstance.execute).toHaveBeenCalledTimes(1);
    });
    describe('If problem is non-eligible', () => {
      it('should send it to non eligible service bus', async () => {
        // given
        process.env.NON_ELIGIBLE_PROBLEM_TOPIC = 'sbt-noneligible-problem';
        const mock: any = {
          get: () =>
            Promise.resolve({
              data: { items: [{ ...problemFromOrdsItem, problem_type_code: 'BAD_CODE' }], hasMore: false },
            }),
        };
        jest.spyOn(apiOrds, 'getAxiosInstance').mockReturnValue(mock);
        spyApi.getHubDataImportParamByType.mockResolvedValue(null);
        spyApi.patchHubDataImportParamLastUpdatedDate.mockResolvedValue(null);
        spyApi.fetchAllLookupItems.mockResolvedValue([lookup]);

        const payload = {
          input: '9/10/2020',
        };

        // when
        await problemLogDataImporter(context, payload);

        // then
        expect(spyOrds.getAxiosInstance).toHaveBeenCalledTimes(1);
        expect(spyApi.fetchAllLookupItems).toHaveBeenCalledTimes(1);
        expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
        expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-noneligible-problem', {
          ...problemItem,
          problemTypeCode: 'BAD_CODE',
        });
        expect(serviceBusBufferInstance.execute).toHaveBeenCalledTimes(1);
      });
    });
  });
});
