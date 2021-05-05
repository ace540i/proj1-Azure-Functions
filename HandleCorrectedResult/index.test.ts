import { Context } from '@azure/functions';
import * as serviceBus from '../utils/serviceBus';
import * as exclusions from './utils/exclusions';
import * as entities from './utils/entities';
import * as facilityUtils from '../utils/facilities';
import {
  AlertTypesEnum,
  IAlertDTO,
  IAlertHistoryItemDTO,
  ISavedTestResult,
  QueueStatusEnum,
  ResultDataDTO,
} from '../types';
import handleCorrectedResult from './index';
import * as functions from './utils/functions';
import { DayTypeEnum, IFacilityDetails } from '../types';
import { QueueStatusReasonEnum } from '../types/AlertHistoryEnums';
import * as apiClient from '../services/api-client';
import { IClassificationRule } from '../TierClassificationFunction/types';
import * as alertsUtils from '../TierClassificationFunction/utils/alerts';

const classifierInstance = {
  classify: jest.fn(),
  getHighestTier: jest.fn(),
  getReasoningSteps: jest.fn(),
};

jest.mock('../TierClassificationFunction/utils/classification/ResultGroupClassifier', () => {
  return jest.fn().mockImplementation(() => classifierInstance);
});

process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
process.env.TIER_CLASSIFICATION_TOPIC = 'sbt-eligible-test';

describe('HandleCorrectedResult', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
  process.env.TIER_CLASSIFICATION_TOPIC = 'sbt-eligible-test';

  const sendToServiceBusTopic = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);
  const isTestCodeExcluded = jest.spyOn(exclusions, 'isTestCodeExcluded').mockReturnValue(false);

  const getFacilityInfo = jest.spyOn(facilityUtils, 'getFacilityInfo').mockResolvedValue({
    facility: { hlabNum: '123' } as IFacilityDetails,
    facilityType: 2,
  });

  const getExistingAlert = jest.spyOn(entities, 'getExistingAlert').mockResolvedValue({} as IAlertDTO);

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
    createAlert: jest.spyOn(apiClient, 'createAlert').mockResolvedValue({} as IAlertDTO),
    logException: jest.spyOn(apiClient, 'logException').mockResolvedValue(),
    updateAlert: jest.spyOn(apiClient, 'updateAlert').mockResolvedValue({} as IAlertDTO),
    createAlertHistoryItem: jest
      .spyOn(apiClient, 'createAlertHistoryItem')
      .mockResolvedValue({} as IAlertHistoryItemDTO),
    createTestResult: jest.spyOn(apiClient, 'createTestResult').mockResolvedValue({} as ISavedTestResult),
    getExistingTestResult: jest.spyOn(apiClient, 'getExistingTestResult').mockResolvedValue(null),
    updateTestResult: jest.spyOn(apiClient, 'updateTestResult'),
    fetchCSOperatingHours: jest.spyOn(apiClient, 'fetchCSOperatingHours'),
  };

  const processSubGroup = jest.spyOn(functions, 'processSubGroup').mockReset().mockResolvedValue();
  const updateExistingAlert = jest.spyOn(functions, 'updateExistingAlert').mockReset().mockResolvedValue();
  const createOrUpdateTestResult = jest
    .spyOn(alertsUtils, 'createOrUpdateTestResult')
    .mockResolvedValue({} as ISavedTestResult);

  const createTierZeroAlert = jest.spyOn(functions, 'createTierZeroAlert').mockReset().mockResolvedValue();

  beforeEach(() => {
    sendToServiceBusTopic.mockReset();
  });

  describe('Main process', () => {
    beforeEach(() => {
      processSubGroup.mockReset();
    });

    it('should forward data to non-eligible topic if test code is excluded', async () => {
      // given

      isTestCodeExcluded.mockReset().mockReturnValue(true);
      sendToServiceBusTopic.mockReset().mockResolvedValue(null);

      const group = [{ requisitionId: 'REQ-123' }] as ResultDataDTO[];

      // when
      await handleCorrectedResult(context, group);

      // then
      expect(sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(sendToServiceBusTopic).toHaveBeenCalledWith(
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
        isTestCodeExcluded.mockReset().mockReturnValue(false);

        getFacilityInfo.mockReset().mockResolvedValue({
          facility: { hlabNum: '123' } as IFacilityDetails,
          facilityType: 2,
        });

        group = [
          {
            requisitionId: 'REQ-123',
            receivingFacility1: 'A100200',
            receivingFacility2: '12019E',
            eastWestFlag: 'SE',
            textualNumericResult: '2.3',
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

      it('should classify the whole group of orderMethod is micro', async () => {
        group = [
          {
            requisitionId: 'REQ-123',
            receivingFacility1: 'A100200',
            eastWestFlag: 'SE',
            textualNumericResult: '2.3',
            compoundTestCode: '777',
            testCode: '777E',
            orderMethod: 'MICRO',
          },
          {
            requisitionId: 'REQ-123',
            receivingFacility1: 'A100200',
            eastWestFlag: 'SE',
            textualNumericResult: '2.3',
            compoundTestCode: '777',
            testCode: '777C',
            orderMethod: 'MICRO',
          },
        ] as ResultDataDTO[];

        // when
        await handleCorrectedResult(context, group);

        // then
        expect(processSubGroup).toHaveBeenCalledTimes(1);

        expect(processSubGroup).toHaveBeenCalledWith(context, group, expect.objectContaining({ hlabNum: '123' }), 2, 0);
      });

      it('should split results if orderMethod is not micro', async () => {
        // given

        group = [
          {
            requisitionId: 'REQ-123',
            receivingFacility1: 'A100200',
            eastWestFlag: 'SE',
            textualNumericResult: '2.3',
            compoundTestCode: '777',
            testCode: '777E',
            orderMethod: 'CHEM',
          },
          {
            requisitionId: 'REQ-123',
            receivingFacility1: 'A100200',
            eastWestFlag: 'SE',
            textualNumericResult: '2.3',
            compoundTestCode: '777',
            testCode: '777C',
            orderMethod: 'CHEM',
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
        receivingFacility1: 'A100200',
        eastWestFlag: 'SE',
        textualNumericResult: '2.3',
        compoundTestCode: '777',
        testCode: '777E',
        orderMethod: 'CHEM',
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
        expect(sendToServiceBusTopic).toHaveBeenCalledTimes(1);
        expect(sendToServiceBusTopic).toHaveBeenCalledWith('sbt-eligible-test', subGroup);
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
        receivingFacility1: 'A100200',
        eastWestFlag: 'SE',
        textualNumericResult: '2.3',
        compoundTestCode: '777',
        testCode: '777E',
        orderMethod: 'MICRO',
      },
      {
        requisitionId: 'REQ-123',
        receivingFacility1: 'A100200',
        eastWestFlag: 'SE',
        textualNumericResult: '2.3',
        compoundTestCode: '777',
        testCode: '777C',
        orderMethod: 'MICRO',
      },
    ] as ResultDataDTO[];

    const reasoningSteps = ['Loading rules.', 'Result classified.'];

    beforeAll(() => {
      updateExistingAlert.mockRestore();
    });

    it('should call update alert', async () => {
      // given
      spyApi.updateAlert.mockReset();
      spyApi.fetchCSOperatingHours.mockResolvedValue({
        id: 3,
        dayType: DayTypeEnum.MONDAY,
        openTime: '1970-01-01T11:30:00.000Z',
        closeTime: '1970-01-01T03:30:00.000Z',
      });

      // when
      await functions.updateExistingAlert(existingAlert, newTier, subGroup, fakeFacility, reasoningSteps);

      // then

      expect(spyApi.updateAlert).toHaveBeenCalledTimes(1);

      expect(spyApi.updateAlert).toHaveBeenCalledWith(
        existingAlert.id,
        expect.objectContaining({
          tier: newTier,
          queueStatus: 0,
          tags: ['Custom', 'Corrected'],
          classificationReason: 'Loading rules. Result classified.',
          alertType: AlertTypesEnum.CORRECTED,
        }),
      );
    });

    it('should create alert history item', async () => {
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
    });

    it('should create/update each test result', async () => {
      // given
      createOrUpdateTestResult.mockReset();

      // when
      await functions.updateExistingAlert(existingAlert, newTier, subGroup, fakeFacility, reasoningSteps);

      // then
      expect(createOrUpdateTestResult).toHaveBeenCalledTimes(2);

      expect(createOrUpdateTestResult).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          resultTestCode: '777E',
        }),
      );

      expect(createOrUpdateTestResult).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          resultTestCode: '777C',
        }),
      );
    });
  });
});
