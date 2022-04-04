import { Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { IProblemHubDataDTO, IProblemTypeLookupInfo, IProblemLogDTO, ICreateProblemLogApiDTO } from '../types';
import * as functions from '../HandleEligibleProblemFunction/utils/problem-type-data';
const serviceBusBufferInstance = {
  sendToServiceBusQueue: jest.fn(),
  sendBatchToServiceBusTopic: jest.fn(),
  execute: jest.fn(),
};
// eslint-disable-next-line import/first
import handleEligibleProblems from './index';

jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});

const expectedResult = {
  problemLogDataSourcePK: 11111,
  requisitionId: '0BGM8JT',
  accessionNumber: 'ECMPD',
  patientId: '7001528350',
  patientName: 'SPECTRAH, INSTANCE',
  patientModality: 12,
  patientType: 2,
  problemType: 7,
  problemTypeName: 'ECUBE Missing Patient Data',
  orderTestCode: 'ECMPD',
  orderTestName: 'ECMPD',
  testComment: 'eCube:623,635',
  hlabFacilityNumber: 'A100443',
  hlabFacilityAccountNumber: '12019E',
  fmcNumber: '12019',
  labLocation: 0,
  orderSystem: 'I',
  userComment: 'ECMPD:66N,66P,66U',
  problemStatus: 2,
  workflowType: 3,
  department: 4,
  collectionDateTime: '2022-03-26T04:00:00.000Z',
  problemStartDateTime: '2022-03-28T23:03:04.000Z',
  createdBy: 'SOARIAN',
  hubTimeCreated: '2022-03-28T23:17:01.380Z',
  hubLastUpdateTime: '2022-03-28T23:17:01.000Z',
  problemTypeDataJson: {
    paneltestcd: ['623', '635'],
    analytecd: ['623V', '62C', '62D', '62T', '623T', '62K', '62A', '62P'],
    prompt: [
      'Volume, Urine',
      'Height (cm)',
      'Drain Volume, PD Fluid',
      'Collection Time, PD Fluid',
      'Collection Time, Urine',
      'Weight (kg)',
      'Amputee Status',
      'Amputee Parts',
    ],
  },
  timeCreated: '2022-03-30T13:22:29.277Z',
  placLastUpdateTime: '2022-03-30T13:22:29.277Z',
  tubeCode: null,
  tubeDescription: null,
  patientDateOfBirth: null,
  callbackTime: null,
  id: 91419,
};

describe('HandleEligibleProblems function', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const problem: ICreateProblemLogApiDTO = {
    problemItem: {
      problemLogDataPk: 11111,
      requisitionId: '0BGM8JT',
      accessionNumber: 'ECMPD',
      hlabFacilityNum: 'A100443',
      collectionDate: '2022-03-26T04:00:00Z',
      patientId: '7001528350',
      patientDob: '1960-05-29T04:00:00Z',
      patientName: 'SPECTRAH, INSTANCE',
      patientType: 'ES',
      modalityCode: 'NA',
      orderTestCode: 'ECMPD',
      orderTestName: 'ECMPD',
      problemTypeCode: 'ECMPD',
      problemTypeName: 'ECUBE Missing Patient Data',
      problemStartDate: '2022-03-28T23:03:04Z',
      enteredBy: 'SOARIAN',
      problemTypeComment: 'ECMPD:66N,66P,66U',
      testComment: 'eCube:623,635',
      historicalComment: '',
      hmptQueueType: '',
      labFk: 5,
      labLocation: 'E',
      zom149: '',
      sourceLabSystem: 'HLAB',
      sessionId: 14895768,
      createdDate: '2022-03-28T23:17:01.380Z',
      createdBy: 'LOAD_PROBLEM_LOG_DATA_PKG',
      lastUpdatedDate: '2022-03-28T23:17:01Z',
      lastUpdatedBy: 'TRANSFORM_ECMPD_FOR_PL',
    },
    lookupItem: {
      workflowType: 3,
      initialDepartment: 4,
      initialStatus: 2,
    },
    problemTypeDataJson:
      '{"paneltestcd":["623","635"],"analytecd":["623V","62C","62D","62T","623T","62K","62A","62P"],"prompt":["Volume, Urine","Height (cm)","Drain Volume, PD Fluid","Collection Time, PD Fluid","Collection Time, Urine","Weight (kg)","Amputee Status","Amputee Parts"]}',
  };

  const getProblemTypeData = jest.spyOn(functions, 'getProblemTypeData').mockReturnValue(null);
  const createOrReplaceProblem = jest
    .spyOn(apiClient, 'createOrReplaceProblem')
    .mockResolvedValue({} as IProblemLogDTO);
  const problemItem: IProblemHubDataDTO = problem.problemItem;
  const lookupItem: IProblemTypeLookupInfo = problem.lookupItem;
  const problemTypeDataJson: string = problem.problemTypeDataJson;

  beforeEach(() => {
    getProblemTypeData.mockReset();
    createOrReplaceProblem.mockReset();
  });

  describe('Create or update a problem', () => {
    it('should create or update a problem and send to service bus', async () => {
      // given
      serviceBusBufferInstance.execute.mockReset();
      getProblemTypeData.mockResolvedValue(problemTypeDataJson as string);
      createOrReplaceProblem.mockResolvedValue((expectedResult as unknown) as IProblemLogDTO);
      serviceBusBufferInstance.sendToServiceBusQueue.mockReset();
      serviceBusBufferInstance.execute.mockReset();

      // when
      await handleEligibleProblems(context, {
        problemItem,
        lookupItem,
      });

      // then
      expect(getProblemTypeData).toHaveBeenCalledTimes(1);
      expect(getProblemTypeData).toBeCalledWith(problemItem, context);
      expect(createOrReplaceProblem).toHaveBeenCalledTimes(1);
      expect(createOrReplaceProblem).toBeCalledWith(problem);
      expect(serviceBusBufferInstance.execute).toHaveBeenCalledTimes(1);
    });
  });
});
