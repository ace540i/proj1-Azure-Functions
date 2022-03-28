import { Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { IClassificationRule } from '../TierClassificationFunction/types';
import { AlertTypesEnum, DayTypeEnum, IAlertDTO, IFacilityDetails, ResultDataDTO } from '../types';
import * as facilityUtils from '../utils/facilities';
/*
 * need to be instancied before  importing tested functions
 * due to the creation of functions module scoped servicebus buffer instance
 */
/* eslint-disable */
const serviceBusBufferInstance = {
  sendToServiceBusTopic: jest.fn(),
  execute: jest.fn(),
};
import handleCorrectedResult from './index';
import * as entities from './utils/entities';
import * as exclusions from '../utils/exclusions';
import * as functions from './utils/functions';
import * as callbackTime from '../TierClassificationFunction/utils/callback-time/compute-callback-time';
jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});
const classifierInstance = {
  classify: jest.fn(),
  getHighestTier: jest.fn(),
  getReasoningSteps: jest.fn(),
};
jest.mock('../TierClassificationFunction/utils/classification/ResultGroupClassifier', () => {
  return jest.fn().mockImplementation(() => classifierInstance);
});
/* eslint-enable */
process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
process.env.TIER_CLASSIFICATION_TOPIC = 'sbt-eligible-test';

describe('HandleCorrectedResult', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
  process.env.TIER_CLASSIFICATION_TOPIC = 'sbt-eligible-test';

  const isCancelCorrectedTestCodeExcluded = jest
    .spyOn(exclusions, 'isCancelCorrectedTestCodeExcluded')
    .mockReturnValue(false);

  const getFacilityInfo = jest.spyOn(facilityUtils, 'getFacilityInfo').mockResolvedValue({
    facility: { hlabNum: '123' } as IFacilityDetails,
    facilityType: 2,
  });

  const getExistingAlert = jest.spyOn(entities, 'getExistingAlert').mockResolvedValue({} as IAlertDTO);
  const callbackTimeMockResponse = '2022-03-29T03:30:00.000Z';
  const computeCallbackTime = jest
    .spyOn(callbackTime, 'computeCallbackTime')
    .mockResolvedValue(callbackTimeMockResponse);

  const spyApi = {
    fetchFacilityDetailByLocation: jest
      .spyOn(apiClient, 'fetchFacilityDetailByLocation')
      .mockResolvedValue({} as IFacilityDetails),
    getFacilityByHlabNumAndAccountNum: jest
      .spyOn(apiClient, 'getFacilityByHlabNumAndAccountNum')
      .mockResolvedValue({} as IFacilityDetails),
    fetchClassificationRules: jest
      .spyOn(apiClient, 'fetchClassificationRules')
      .mockResolvedValue([] as IClassificationRule[]),
    logException: jest.spyOn(apiClient, 'logException').mockResolvedValue(),
    createOrReplaceAlerts: jest.spyOn(apiClient, 'createOrReplaceAlerts').mockResolvedValue([] as IAlertDTO[]),
    createOrReplaceTestResults: jest.spyOn(apiClient, 'createOrReplaceTestResults').mockResolvedValue([]),
    fetchCSOperatingHours: jest.spyOn(apiClient, 'fetchCSOperatingHours'),
  };

  const processSubGroup = jest.spyOn(functions, 'processSubGroup').mockReset().mockResolvedValue();
  const updateExistingAlert = jest.spyOn(functions, 'updateExistingAlert').mockReset().mockResolvedValue();

  const createTierZeroAlert = jest.spyOn(functions, 'createTierZeroAlert').mockReset().mockResolvedValue();
  const sendMessagesStub = jest.spyOn(functions, 'sendMessages').mockReset();

  beforeEach(() => {
    serviceBusBufferInstance.sendToServiceBusTopic.mockReset();
  });

  describe('Main process', () => {
    beforeEach(() => {
      processSubGroup.mockReset();
      sendMessagesStub.mockReset();
    });

    it('should call the sendMessages at the end of the process', async () => {
      // given

      isCancelCorrectedTestCodeExcluded.mockReset().mockReturnValue(true);
      serviceBusBufferInstance.sendToServiceBusTopic.mockReset().mockResolvedValue(null);

      const group = [{ requisitionId: 'REQ-123' }] as ResultDataDTO[];

      // when
      await handleCorrectedResult(context, group);

      // then
      expect(sendMessagesStub).toHaveBeenCalledTimes(1);
    });

    it('should forward data to non-eligible topic if test code is excluded', async () => {
      // given

      isCancelCorrectedTestCodeExcluded.mockReset().mockReturnValue(true);
      serviceBusBufferInstance.sendToServiceBusTopic.mockReset().mockResolvedValue(null);

      const group = [{ requisitionId: 'REQ-123' }] as ResultDataDTO[];

      // when
      await handleCorrectedResult(context, group);

      // then
      expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledWith(
        'sbt-noneligible-test',
        expect.objectContaining({
          reason: 'Corrected result test code is in ignore list.',
          resultData: group,
        }),
      );
    });

    describe('When test is not excluded', () => {
      let group: ResultDataDTO[] = [];

      beforeEach(() => {
        isCancelCorrectedTestCodeExcluded.mockReset().mockReturnValue(false);

        getFacilityInfo.mockReset().mockResolvedValue({
          facility: { hlabNum: '123' } as IFacilityDetails,
          facilityType: 2,
        });

        group = [
          {
            requisitionId: 'REQ-123',
            hlabNumber: 'A100200',
            accountNumber: '12019E',
            eastWestFlag: 'SE',
            textualResultFull: '2.3',
          },
        ] as ResultDataDTO[];
      });

      it('should fetch facility info', async () => {
        // when
        await handleCorrectedResult(context, group);

        // then
        expect(getFacilityInfo).toHaveBeenCalledTimes(1);
        expect(getFacilityInfo).toHaveBeenCalledWith('A100200', '12019E');
      });

      it('should classify the whole group of testCategory is micro', async () => {
        group = [
          {
            requisitionId: 'REQ-123',
            hlabNumber: 'A100200',
            eastWestFlag: 'SE',
            textualResultFull: '2.3',
            orderTestCode: '777',
            resultTestCode: '777E',
            testCategory: 'MICRO',
          },
          {
            requisitionId: 'REQ-123',
            hlabNumber: 'A100200',
            eastWestFlag: 'SE',
            textualResultFull: '2.3',
            orderTestCode: '777',
            resultTestCode: '777C',
            testCategory: 'MICRO',
          },
        ] as ResultDataDTO[];

        // when
        await handleCorrectedResult(context, group);

        // then
        expect(processSubGroup).toHaveBeenCalledTimes(1);

        expect(processSubGroup).toHaveBeenCalledWith(context, group, expect.objectContaining({ hlabNum: '123' }), 2, 0);
      });

      it('should split results if testCategory is not micro', async () => {
        // given

        group = [
          {
            requisitionId: 'REQ-123',
            hlabNumber: 'A100200',
            eastWestFlag: 'SE',
            textualResultFull: '2.3',
            orderTestCode: '777',
            resultTestCode: '777E',
            testCategory: 'CHEM',
          },
          {
            requisitionId: 'REQ-123',
            hlabNumber: 'A100200',
            eastWestFlag: 'SE',
            textualResultFull: '2.3',
            orderTestCode: '777',
            resultTestCode: '777C',
            testCategory: 'CHEM',
          },
        ] as ResultDataDTO[];

        // when
        await handleCorrectedResult(context, group);

        // then
        expect(processSubGroup).toHaveBeenCalledTimes(2);

        expect(processSubGroup).toHaveBeenCalledWith(
          context,
          [group[0]],
          expect.objectContaining({ hlabNum: '123' }),
          2,
          0,
        );
        expect(processSubGroup).toHaveBeenCalledWith(
          context,
          [group[1]],
          expect.objectContaining({ hlabNum: '123' }),
          2,
          0,
        );
      });
    });
  });

  describe('Function: processSubGroup()', () => {
    const fakeFacility = {
      hlabNum: 'A100200',
    } as IFacilityDetails;

    const subGroup = [
      {
        requisitionId: 'REQ-444',
        hlabNumber: 'A100200',
        eastWestFlag: 'SE',
        textualResultFull: '2.3',
        orderTestCode: '777',
        resultTestCode: '777E',
        testCategory: 'CHEM',
      } as ResultDataDTO,
    ];

    beforeAll(() => {
      processSubGroup.mockRestore();
    });

    it('should classify test result', async () => {
      // given

      classifierInstance.classify.mockReset();

      // when
      await functions.processSubGroup(context, subGroup, fakeFacility, 2, 0);

      // then
      expect(classifierInstance.classify).toHaveBeenCalledTimes(1);
      expect(classifierInstance.classify).toHaveBeenCalledWith(subGroup, 2, 0);
    });

    describe('If there is no Tier and no existing alert', () => {
      beforeEach(() => {
        classifierInstance.classify.mockReset();
        classifierInstance.getHighestTier.mockReturnValue(0);
        getExistingAlert.mockResolvedValue(null);
      });

      it('should create tier 0 alert', async () => {
        // when
        await functions.processSubGroup(context, subGroup, fakeFacility, 2, 0);

        // then
        expect(createTierZeroAlert).toHaveBeenCalledTimes(1);
      });
    });

    describe('If classified in a Tier but no existing alert', () => {
      beforeEach(() => {
        classifierInstance.classify.mockReset();
        classifierInstance.getHighestTier.mockReturnValue(3);
        getExistingAlert.mockResolvedValue(null);
      });

      it('should send to Tier Classification topic', async () => {
        // when
        await functions.processSubGroup(context, subGroup, fakeFacility, 2, 0);

        // then
        expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
        expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-eligible-test', subGroup);
      });
    });

    describe('If classified in a Tier and existing alert found', () => {
      beforeEach(() => {
        updateExistingAlert.mockReset();
        classifierInstance.classify.mockReset();
        classifierInstance.getHighestTier.mockReturnValue({ tierLevel: 3 });
        classifierInstance.getReasoningSteps.mockReturnValue(['step1', 'step2']);
        getExistingAlert.mockResolvedValue({ id: 1 } as IAlertDTO);
      });

      it('should update existing alert', async () => {
        // when
        await functions.processSubGroup(context, subGroup, fakeFacility, 2, 0);

        // then
        expect(updateExistingAlert).toHaveBeenCalledTimes(1);
        expect(updateExistingAlert).toHaveBeenCalledWith({ id: 1 } as IAlertDTO, 3, subGroup, fakeFacility, [
          'step1',
          'step2',
        ]);
      });
    });
  });

  describe('Function: updateExistingAlert()', () => {
    const fakeFacility = {
      hlabNum: 'A100200',
    } as IFacilityDetails;

    const existingAlert = {
      id: 1,
      tags: ['Custom'],
      tier: 2,
    } as IAlertDTO;

    const newTier = 4;

    const subGroup = [
      {
        requisitionId: 'REQ-123',
        hlabNumber: 'A100200',
        eastWestFlag: 'SE',
        textualResultFull: '2.3',
        orderTestCode: '777',
        resultTestCode: '777E',
        testCategory: 'MICRO',
      },
      {
        requisitionId: 'REQ-123',
        hlabNumber: 'A100200',
        eastWestFlag: 'SE',
        textualResultFull: '2.3',
        orderTestCode: '777',
        resultTestCode: '777C',
        testCategory: 'MICRO',
      },
    ] as ResultDataDTO[];

    const reasoningSteps = ['Loading rules.', 'Result classified.'];

    beforeAll(() => {
      updateExistingAlert.mockRestore();
      computeCallbackTime.mockReset().mockResolvedValue(callbackTimeMockResponse);
    });

    it('should call update alerts', async () => {
      // given
      spyApi.createOrReplaceAlerts.mockReset();
      spyApi.fetchCSOperatingHours.mockResolvedValue({
        id: 3,
        dayType: DayTypeEnum.MONDAY,
        openTime: '1970-01-01T11:30:00.000Z',
        closeTime: '1970-01-01T03:30:00.000Z',
      });

      // when
      await functions.updateExistingAlert(existingAlert, newTier, subGroup, fakeFacility, reasoningSteps);

      // then
      expect(computeCallbackTime).toBeCalledWith(2, 1, fakeFacility);

      // then
      expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);

      expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
        {
          id: existingAlert.id,
          tier: newTier,
          queueStatus: 0,
          tags: ['Custom', 'Corrected'],
          classificationReason: 'Loading rules. Result classified.',
          alertType: AlertTypesEnum.CORRECTED,
          callBackByTime: callbackTimeMockResponse,
        },
      ]);
    });
    // createAlertHistoryItem api now part of createOrReplaceAlerts api
    /*it('should create alert history item', async () => {
      // given
      spyApi.createAlertHistoryItem.mockReset();
      spyApi.fetchCSOperatingHours.mockResolvedValue({
        id: 3,
        dayType: DayTypeEnum.MONDAY,
        openTime: '1970-01-01T11:30:00.000Z',
        closeTime: '1970-01-01T03:30:00.000Z',
      });

      // when
      await functions.updateExistingAlert(existingAlert, newTier, subGroup, fakeFacility, reasoningSteps);

      // then

      expect(spyApi.createAlertHistoryItem).toHaveBeenCalledTimes(1);

      expect(spyApi.createAlertHistoryItem).toHaveBeenCalledWith(
        expect.objectContaining({
          alertId: 1,
          user: 'System',
          contactName: null,
          userNotes: `Alert/exception updated from 2 to 4`,
          queueStatus: QueueStatusEnum.CALL,
          queueStatusReason: QueueStatusReasonEnum.RECEIVED,
        }),
      );
    });*/

    it('should create/update each test result', async () => {
      // given
      spyApi.createOrReplaceTestResults.mockReset();

      // when
      await functions.updateExistingAlert(existingAlert, newTier, subGroup, fakeFacility, reasoningSteps);

      // then
      expect(spyApi.createOrReplaceTestResults).toHaveBeenCalledTimes(1);

      expect(spyApi.createOrReplaceTestResults).toHaveBeenCalledWith(1, [
        expect.objectContaining({
          resultTestCode: '777E',
        }),
        expect.objectContaining({
          resultTestCode: '777C',
        }),
      ]);
    });
  });
});
