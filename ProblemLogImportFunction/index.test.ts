import { Context } from '@azure/functions';
import { omit } from 'lodash';
import * as apiClient from '../services/api-client';
import * as serviceBus from '../utils/serviceBus';
import * as apiOrds from '../services/api-ords';
import problemLogDataImporter from './index';
import { IProblemHubDataDTO, IProblemLogDTO, IProblemTypeLookup, IProblemTypeLookupInfo } from '../types';

describe('Function: Problem Log Import', () => {
  const problemItem = {
    requisitionId: '03110XM',
    accessionNumber: '600300999',
    patientId: '8000011111',
    patientName: 'John Doe',
    modalityCode: 'HE',
    patientType: 'ES',
    problemTypeCode: 'DDOV',
    problemTypeName: 'Problem Name',
    orderTestCode: '200',
    orderTestName: 'Culture, Blood-2nd Set',
    testComment: 'No',
    hlabFacilityNum: 'B121737',
    labLocation: 'E',
    problemTypeComment: 'Lavender',
    collectionDate: '2018-09-11T00:00:00',
    problemStartDate: '2018-09-11T14:12:27',
    enteredBy: 'Johanne Doe',
    lastUpdatedDate: '2020-11-13T14:52:26.865427',
  } as IProblemHubDataDTO;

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
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  jest.mock('process');

  const spyApi = {
    fetchAllLookupItems: jest.spyOn(apiClient, 'fetchAllLookupItems'),
    getLastUpdatedProblem: jest.spyOn(apiClient, 'getLastUpdatedProblem'),
  };

  const spyBus = {
    sendToServiceBusTopic: jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null),
  };

  const spyOrds = {
    getAxiosInstance: jest.spyOn(apiOrds, 'getAxiosInstance'),
  };

  beforeEach(() => {
    spyApi.fetchAllLookupItems.mockReset();
    spyApi.getLastUpdatedProblem.mockReset();
    spyBus.sendToServiceBusTopic.mockReset();
    spyOrds.getAxiosInstance.mockReset();
  });

  describe('If problem is eligible', () => {
    it('should send it to eligible service bus', async () => {
      // given
      process.env.ELIGIBLE_PROBLEM_TOPIC = 'sbt-eligible-problem';
      const mock: any = {
        get: () => Promise.resolve({ data: { items: [problemItem], hasMore: false } }),
      };
      spyOrds.getAxiosInstance.mockReturnValue(mock);
      spyApi.fetchAllLookupItems.mockResolvedValue([lookup]);
      spyApi.getLastUpdatedProblem.mockResolvedValue({} as IProblemLogDTO);
      const lookupItem: IProblemTypeLookupInfo = omit(lookup, 'id', 'problemType', 'problemTypeName');

      const payload = {
        input: '9/10/2020',
      };

      // when
      await problemLogDataImporter(context, payload);

      // then
      expect(spyOrds.getAxiosInstance).toHaveBeenCalledTimes(1);
      expect(spyApi.fetchAllLookupItems).toHaveBeenCalledTimes(1);
      expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-eligible-problem', {
        problemItem,
        lookupItem,
      });
    });
    describe('If problem is non-eligible', () => {
      it('should send it to non eligible service bus', async () => {
        // given
        process.env.NON_ELIGIBLE_PROBLEM_TOPIC = 'sbt-noneligible-problem';
        const mock: any = {
          get: () =>
            Promise.resolve({ data: { items: [{ ...problemItem, problemTypeCode: 'BAD_CODE' }], hasMore: false } }),
        };
        jest.spyOn(apiOrds, 'getAxiosInstance').mockReturnValue(mock);
        spyApi.fetchAllLookupItems.mockResolvedValue([lookup]);
        spyApi.getLastUpdatedProblem.mockResolvedValue({} as IProblemLogDTO);

        const payload = {
          input: '9/10/2020',
        };

        // when
        await problemLogDataImporter(context, payload);

        // then
        expect(spyOrds.getAxiosInstance).toHaveBeenCalledTimes(1);
        expect(spyApi.fetchAllLookupItems).toHaveBeenCalledTimes(1);
        expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
        expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-noneligible-problem', {
          ...problemItem,
          problemTypeCode: 'BAD_CODE',
        });
      });
    });
  });
});
