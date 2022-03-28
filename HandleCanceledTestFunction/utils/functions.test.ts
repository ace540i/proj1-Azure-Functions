import { Context } from '@azure/functions';
import * as entityUtils from '../../HandleCorrectedResult/utils/entities';
import * as apiClient from '../../services/api-client';
/*
 * need to be instancied before  importing tested functions
 * due to the creation of functions module scoped servicebus buffer instance
 */
/* eslint-disable */
import { getServiceBusBufferMock } from '../../test-data/utils/service-bus';
const serviceBusBufferInstance = getServiceBusBufferMock();
import * as callbackTime from '../../TierClassificationFunction/utils/callback-time/compute-callback-time';
import { IAlertDTO, IFacilityDetails, ResultDataDTO } from '../../types';
import * as facilityUtils from '../../utils/facilities';
import * as functions from './functions';
/* eslint-enable */
jest.mock('../../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});
describe('HandleCanceledTest / utils / functions', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const callbackTimeMockResponse = '2021-05-01T00:00:00.000Z';

  const getFacilityInfo = jest.spyOn(facilityUtils, 'getFacilityInfo').mockResolvedValue(null);
  const getExistingAlert = jest.spyOn(entityUtils, 'getExistingAlert').mockResolvedValue({} as IAlertDTO);
  const computeCallbackTime = jest
    .spyOn(callbackTime, 'computeCallbackTime')
    .mockResolvedValue(callbackTimeMockResponse);
  const createOrReplaceAlerts = jest.spyOn(apiClient, 'createOrReplaceAlerts').mockResolvedValue([] as IAlertDTO[]);
  const createOrReplaceTestResults = jest.spyOn(apiClient, 'createOrReplaceTestResults').mockResolvedValue([]);

  describe('Method: isCancellationReasonReportable', () => {
    it('should return false if reason is in ignore list', () => {
      // given
      const reason = 'Non reportable cancellation';

      // when
      const output = functions.isCancellationReasonReportable(reason);

      // then
      expect(output).toBeFalsy();
    });

    it('should return true if reason is NOT in ignore list', () => {
      // given
      const reason = 'Some other reason';

      // when
      const output = functions.isCancellationReasonReportable(reason);

      // then
      expect(output).toBeTruthy();
    });
  });

  describe('Method: loadResultData()', () => {
    const processSubGroup = jest.spyOn(functions, 'processSubGroup').mockResolvedValue();

    beforeEach(() => {
      getFacilityInfo.mockReset().mockResolvedValue({
        facilityType: 0,
        facility: {
          hlabNum: 'A100200',
        } as IFacilityDetails,
      });

      processSubGroup.mockReset();
    });

    it('should call getFacilityInfo with expected parameters', async () => {
      // given

      const resultData = [
        {
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'chem',
        },
      ] as ResultDataDTO[];

      // when
      await functions.loadResultData(context, resultData);

      // then
      expect(getFacilityInfo).toBeCalledTimes(1);
      expect(getFacilityInfo).toBeCalledWith('A100200', 'B200300');
    });

    it('should process whole group if testCategory is micro', async () => {
      // given

      const resultData = [
        {
          resultTestCode: '777E',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'MICRO',
        },
        {
          resultTestCode: '777F',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'MICRO',
        },
      ] as ResultDataDTO[];

      // when
      await functions.loadResultData(context, resultData);

      // then
      expect(processSubGroup).toBeCalledTimes(1);
      expect(processSubGroup).toBeCalledWith(context, resultData, expect.anything());
    });

    it('should split results if testCategory is not micro', async () => {
      // given

      const resultData = [
        {
          resultTestCode: '777E',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'CHEM',
        },
        {
          resultTestCode: '777F',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'CHEM',
        },
      ] as ResultDataDTO[];

      // when
      await functions.loadResultData(context, resultData);

      // then
      expect(processSubGroup).toBeCalledTimes(2);
      expect(processSubGroup).toBeCalledWith(context, [resultData[0]], expect.anything());
      expect(processSubGroup).toBeCalledWith(context, [resultData[1]], expect.anything());
    });
  });

  describe('Method: processSubGroup()', () => {
    const createTierZeroAlert = jest.spyOn(functions, 'createTierZeroAlert').mockResolvedValue();
    const updateExistingAlert = jest.spyOn(functions, 'updateExistingAlert').mockResolvedValue();

    const facility = {
      hlabNum: 'A100200',
    } as IFacilityDetails;

    const groupedResults = [
      {
        resultTestCode: '777E',
        hlabNumber: 'A100200',
        accountNumber: 'B200300',
        testCategory: 'CHEM',
      },
    ] as ResultDataDTO[];

    beforeEach(() => {
      jest.spyOn(functions, 'processSubGroup').mockRestore();
      getExistingAlert.mockReset();
      createTierZeroAlert.mockReset();
      updateExistingAlert.mockReset();
    });

    it('should call getExistingAlert with expected params', async () => {
      // given

      // when
      await functions.processSubGroup(context, groupedResults, facility);

      // then
      expect(getExistingAlert).toBeCalledTimes(1);
      expect(getExistingAlert).toBeCalledWith(groupedResults[0]);
    });

    it('should create new alert if no existing alert found', async () => {
      // given
      getExistingAlert.mockResolvedValue(null);

      // when
      await functions.processSubGroup(context, groupedResults, facility);

      // then
      expect(createTierZeroAlert).toBeCalledTimes(1);
      expect(createTierZeroAlert).toBeCalledWith(groupedResults, facility);

      expect(updateExistingAlert).not.toHaveBeenCalled();
    });

    it('should update alert if a previous alert exists', async () => {
      // given
      const existingAlert = {
        id: 987,
      } as IAlertDTO;

      getExistingAlert.mockResolvedValue(existingAlert);

      // when
      await functions.processSubGroup(context, groupedResults, facility);

      // then
      expect(createTierZeroAlert).not.toHaveBeenCalled();

      expect(updateExistingAlert).toBeCalledTimes(1);
      expect(updateExistingAlert).toBeCalledWith(existingAlert, groupedResults, facility);
    });
  });

  describe('Method: createTierZeroAlert()', () => {
    beforeEach(() => {
      jest.spyOn(functions, 'createTierZeroAlert').mockRestore();
      computeCallbackTime.mockReset().mockResolvedValue(callbackTimeMockResponse);
    });

    it('should create alert with Tier 0', async () => {
      // given

      createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 1 }] as IAlertDTO[]);
      createOrReplaceTestResults.mockReset();

      const facility = {
        hlabNum: 'A100200',
      } as IFacilityDetails;

      const groupedResults = [
        {
          resultTestCode: '777E',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'CHEM',
          orderTestCode: '777',
          requisitionId: 'QS032B',
          accessionNumber: '13QS032B',
          alertCallDataPk: 1,
        },
      ] as ResultDataDTO[];

      // when
      await functions.createTierZeroAlert(groupedResults, facility);

      // then
      expect(computeCallbackTime).toBeCalledWith(2, 1, facility);

      expect(createOrReplaceAlerts).toBeCalledTimes(1);
      expect(createOrReplaceAlerts).toBeCalledWith([
        expect.objectContaining({
          tier: 0,
          callBackByTime: callbackTimeMockResponse,
        }),
      ]);
      expect(createOrReplaceTestResults).toBeCalledTimes(1);
    });

    it('should add Corrected tag to new alert', async () => {
      // given

      createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 1 }] as IAlertDTO[]);
      createOrReplaceTestResults.mockReset();

      const facility = {
        hlabNum: 'A100200',
      } as IFacilityDetails;

      const groupedResults = [
        {
          resultTestCode: '777E',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'CHEM',
          resultComment: 'The released value of 15 was canceled on 01/01/01 00:00.',
          orderTestCode: '777',
          requisitionId: 'QS032B',
          accessionNumber: '13QS032B',
          alertCallDataPk: 1,
        },
      ] as ResultDataDTO[];

      // when
      await functions.createTierZeroAlert(groupedResults, facility);

      // then

      expect(createOrReplaceAlerts).toBeCalledTimes(1);
      expect(createOrReplaceAlerts).toBeCalledWith([
        expect.objectContaining({
          tags: ['Corrected'],
        }),
      ]);
      expect(createOrReplaceTestResults).toBeCalledTimes(1);
    });
  });

  describe('Method: updateExistingAlert()', () => {
    beforeEach(() => {
      jest.spyOn(functions, 'updateExistingAlert').mockRestore();
      computeCallbackTime.mockReset().mockResolvedValue(callbackTimeMockResponse);
    });

    it('should update alert with Tier 0', async () => {
      // given

      const existingAlert = {
        id: 123,
        tags: [],
      } as IAlertDTO;

      createOrReplaceAlerts.mockReset();

      const facility = {
        hlabNum: 'A100200',
      } as IFacilityDetails;

      const groupedResults = [
        {
          resultTestCode: '777E',
          hlabNumber: 'A100200',
          accountNumber: 'B200300',
          testCategory: 'CHEM',
        },
      ] as ResultDataDTO[];

      // when
      await functions.updateExistingAlert(existingAlert, groupedResults, facility);

      // then
      expect(computeCallbackTime).toBeCalledWith(2, 1, facility);

      expect(createOrReplaceAlerts).toBeCalledTimes(1);
      expect(createOrReplaceAlerts).toBeCalledWith([
        {
          id: 123,
          tier: 0,
          callBackByTime: callbackTimeMockResponse,
          queueStatus: 0,
          classificationReason: 'Reportable cancellation, updated as Tier 0.',
          tags: [],
        },
      ]);

      // createAlertHistoryItem api now part of createOrReplaceAlerts api
      /*
      expect(createAlertHistoryItem).toHaveBeenCalledTimes(1);
      expect(createAlertHistoryItem).toHaveBeenCalledWith(
        expect.objectContaining({
          alertId: 123,
          user: 'System',
          callBackByTime: callbackTimeMockResponse,
          queueStatus: 0,
        }),
      );*/
    });
  });

  it('should add Corrected tag to existing alert', async () => {
    // given

    const existingAlert = {
      id: 123,
      tags: [],
    } as IAlertDTO;

    createOrReplaceAlerts.mockReset();

    const facility = {
      hlabNum: 'A100200',
    } as IFacilityDetails;

    const groupedResults = [
      {
        resultTestCode: '777E',
        hlabNumber: 'A100200',
        accountNumber: 'B200300',
        testCategory: 'CHEM',
        resultComment: 'The released value of 15 was canceled on 01/01/01 00:00.',
      },
    ] as ResultDataDTO[];

    // when
    await functions.updateExistingAlert(existingAlert, groupedResults, facility);

    // then
    expect(computeCallbackTime).toBeCalledWith(2, 1, facility);

    // then
    expect(createOrReplaceAlerts).toBeCalledTimes(1);
    expect(createOrReplaceAlerts).toBeCalledWith([
      {
        id: 123,
        callBackByTime: callbackTimeMockResponse,
        classificationReason: 'Reportable cancellation, updated as Tier 0.',
        tags: ['Corrected'],
        queueStatus: 0,
        tier: 0,
      },
    ]);
  });
});
