import { Context } from '@azure/functions';
import tierClassificationFunction from './index';
import * as apiClient from '../services/api-client';
import * as enumMappers from './utils/enum-mappers';
import * as tags from './utils/tags';
import * as serviceBus from '../utils/serviceBus';
import { IClassificationRule, IEngineRule, PatientTypeEnum } from './types';
import * as rulesHelpers from './utils/classification/rules';
import * as rulesParser from './utils/classification/rules-parser';
import * as alertMapper from './utils/mapper-ac-alert';
import { AlertTypesEnum, IAlertDataWithResults, IAlertDTO, IFacilityDetails, ResultDataDTO } from '../types';
import * as alertUtils from './utils/alerts';
import * as callBackTime from './utils/callback-time/compute-callback-time';

process.env.REPORT_SUMMARY_QUEUE = 'report-summary-queue';
process.env.IMMEDIATE_REPORT_QUEUE = 'report-immediate-queue';

describe('Function: Tier Classification', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const spyApi = {
    fetchFacilityDetailByLocation: jest.spyOn(apiClient, 'fetchFacilityDetailByLocation'),
    getFacilityByHlabNumAndAccountNum: jest.spyOn(apiClient, 'getFacilityByHlabNumAndAccountNum'),
    fetchClassificationRules: jest.spyOn(apiClient, 'fetchClassificationRules'),
    fetchExceptionRules: jest.spyOn(apiClient, 'fetchExceptionRules').mockResolvedValue([]),
    createOrReplaceAlerts: jest.spyOn(apiClient, 'createOrReplaceAlerts').mockResolvedValue([]),
    createOrReplaceTestResults: jest.spyOn(apiClient, 'createOrReplaceTestResults').mockResolvedValue([]),
    logException: jest.spyOn(apiClient, 'logException').mockResolvedValue(),
  };

  const spyBus = {
    sendToServiceBusTopic: jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null),
    sendToServiceBusQueue: jest.spyOn(serviceBus, 'sendToServiceBusQueue').mockResolvedValue(null),
  };

  const applyTier1Exceptions = jest.spyOn(alertUtils, 'applyTier1Exception');
  const shouldBeIncludedInSummaryReport = jest.spyOn(alertUtils, 'shouldBeIncludedInSummaryReport');

  jest.spyOn(callBackTime, 'computeCallbackTime').mockResolvedValue('2020-04-01 10:30:00');

  describe('If payload is not a valid array', () => {
    it('should log a message if payload is not a array', async () => {
      // given
      const payload = 'not a valid array';

      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(context.log.error).toHaveBeenCalledWith('Given result data is not a valid array.');
    });

    it('should log a message if array is empty', async () => {
      // given
      const payload = [];

      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(context.log.error).toHaveBeenCalledWith('Given result data is not a valid array.');
    });
  });

  describe('Facility details fetch', () => {
    it('should fetch facility using the right ID', async () => {
      // given
      const payload = [
        {
          hlabNumber: '123',
          accountNumber: '123E',
        },
      ] as ResultDataDTO[];

      // when
      try {
        await tierClassificationFunction(context, payload);
      } catch (e) {
        // handled error
      }

      // then
      expect(spyApi.getFacilityByHlabNumAndAccountNum).toHaveBeenCalledTimes(1);
      expect(spyApi.getFacilityByHlabNumAndAccountNum).toHaveBeenCalledWith('123', '123E');
    });
  });

  describe('Map Patient Type and Facility Type', () => {
    it('should call getFacilityTypeValue and getPatientTypeValue with the right arguments', async () => {
      // given

      const payload = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          patientType: 'Type2',
        },
      ] as ResultDataDTO[];

      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'E',
      } as IFacilityDetails);

      const spyFacilityType = jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(1);
      const spyPatientType = jest.spyOn(enumMappers, 'getPatientTypeValue');

      // when
      try {
        await tierClassificationFunction(context, payload);
      } catch (e) {
        // handled error
      }

      // then
      expect(spyFacilityType).toHaveBeenCalledWith('E');
      expect(spyPatientType).toHaveBeenCalledWith('Type2');
    });
  });

  describe('Fetch rules from DB', () => {
    let payload;

    beforeEach(() => {
      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'I',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      jest.spyOn(rulesParser, 'getSubtestClassification').mockResolvedValue(0);

      payload = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200C',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200D',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200E',
        },
      ] as ResultDataDTO[];
    });

    it('should fetch rules for each subtest with the resultTestCode', async () => {
      // given
      spyApi.fetchClassificationRules.mockResolvedValue([]);

      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(spyApi.fetchClassificationRules).toHaveBeenCalledTimes(6);
    });

    it('should map DB rules to json engine rules', async () => {
      // given

      spyApi.fetchClassificationRules.mockResolvedValue([
        {
          tier: 1,
          ruleJson: 'Stringified json here',
        },
        {
          tier: 2,
          ruleJson: 'Other stringified json here',
        },
      ] as IClassificationRule[]);

      const formatFunction = jest
        .spyOn(rulesHelpers, 'formatClassificationRuleForEngine')
        .mockReturnValue({} as IEngineRule);

      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(formatFunction).toHaveBeenCalledWith({
        tier: 1,
        ruleJson: 'Stringified json here',
      });

      expect(formatFunction).toHaveBeenCalledWith({
        tier: 2,
        ruleJson: 'Other stringified json here',
      });
    });

    it('should get classification for each subtest', async () => {
      // given

      spyApi.fetchClassificationRules.mockResolvedValue([
        {
          tier: 1,
          ruleJson: 'Stringified json here',
        },
        {
          tier: 2,
          ruleJson: 'Other stringified json here',
        },
      ] as IClassificationRule[]);

      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      const classificationSpy = jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(0);

      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(classificationSpy).toHaveBeenCalledTimes(3);
    });

    it('should fetch rules for each subtest with the orderTestCode', async () => {
      // given

      payload = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          orderTestCode: '750',
          resultTestCode: '750R',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          orderTestCode: '750',
          resultTestCode: '750C',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          orderTestCode: '750',
          resultTestCode: '750E',
          testCategory: 'MICRO',
        },
      ] as ResultDataDTO[];

      spyApi.fetchClassificationRules.mockReset();

      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(spyApi.fetchClassificationRules).toHaveBeenCalledWith(2, 3, '750', 'T');
    });
  });

  describe('If test HAS NOT been classified', () => {
    describe('Case 1: not classified because no classification rule matches', () => {
      it('should send it to non eligible service bus', async () => {
        // given

        process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-non-eligible';

        spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
          intExtStudy: 'I',
        } as IFacilityDetails);

        jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
        jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
        jest.spyOn(rulesParser, 'getSubtestClassification').mockResolvedValue(0);
        spyApi.fetchClassificationRules.mockReset().mockResolvedValue([]);
        spyBus.sendToServiceBusTopic.mockReset();

        const payload = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
          },
        ] as ResultDataDTO[];

        // when
        await tierClassificationFunction(context, payload);

        // then
        expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-non-eligible', {
          reason: 'Test results not classified.',
          resultData: [...payload],
        });
      });
    });

    describe('Case 2: rules exist for this test code, but no condition applies', () => {
      let payload;

      beforeEach(() => {
        spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
          intExtStudy: 'I',
        } as IFacilityDetails);

        jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(1);
        jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(2);

        spyApi.fetchClassificationRules.mockReset().mockResolvedValue([
          {
            id: 1,
            facilityType: 1,
            patientType: 1,
            resultTestCode: '200',
            testStatus: 1,
            tier: 1,
            priority: 1,
            ruleJson: JSON.stringify({ conditions: { any: [] } }),
            notes: '',
          },
          {
            id: 2,
            facilityType: 1,
            patientType: 1,
            resultTestCode: '200',
            testStatus: 1,
            tier: 3,
            priority: 3,
            ruleJson: JSON.stringify({ conditions: { any: [] } }),
            notes: '',
          },
        ] as IClassificationRule[]);

        spyApi.createOrReplaceAlerts.mockReset();
        spyBus.sendToServiceBusTopic.mockReset();

        payload = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'MICRO',
          },
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200D',
            testCategory: 'MICRO',
          },
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200E',
            testCategory: 'MICRO',
          },
        ] as ResultDataDTO[];
      });

      it('should forward data to non-eligible service bus', async () => {
        // given

        process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-non-eligible';
        jest.spyOn(rulesParser, 'getSubtestClassification').mockResolvedValue(0);

        // when
        await tierClassificationFunction(context, payload);

        // then

        expect(spyApi.createOrReplaceAlerts).not.toHaveBeenCalled();

        expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledWith('sbt-non-eligible', {
          reason: 'Test results not classified.',
          resultData: [...payload],
        });
      });
    });
  });

  describe('If test HAS been classified', () => {
    let payload;
    let alertSpy;

    beforeEach(() => {
      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'I',
        hlabNum: '123',
        location: 'E',
        facilityNum: '71662',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      jest.spyOn(tags, 'computeTags').mockReturnValue(['Paged', 'Custom']);
      jest.spyOn(rulesParser, 'getSubtestClassification').mockResolvedValue(0);
      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}, {}, {}] as IClassificationRule[]);
      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);
      jest
        .spyOn(rulesParser, 'getSubtestClassification')
        .mockReset()
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(2);

      alertSpy = spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 999 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: '1',
        accessionNumber: '2',
        orderTestCode: '3',
      } as IAlertDataWithResults);

      payload = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200C',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200D',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200E',
          testCategory: 'MICRO',
        },
      ] as ResultDataDTO[];
    });

    it('should create alert with highest tier', async () => {
      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith([
        {
          tier: 1,
          requisitionId: '1',
          accessionNumber: '2',
          orderTestCode: '3',
          tags: ['Paged', 'Custom'],
          callBackByTime: '2020-04-01 10:30:00',
          classificationReason: expect.any(String),
          alertType: AlertTypesEnum.NORMAL,
          hlabFacilityAccountNumber: '71662E',
          hlabFacilityNumber: '123',
        },
      ]);
    });

    it('should apply Tier 1 exceptions', async () => {
      // when
      await tierClassificationFunction(context, payload);

      // then
      expect(applyTier1Exceptions).toHaveBeenCalled();
    });
  });

  describe('Classification Reason computing', () => {
    it('should create alert with proper classification reason', async () => {
      // given

      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'I',
        hlabNum: '123',
        location: 'E',
        facilityNum: '71662',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      jest.spyOn(tags, 'computeTags').mockReturnValue([]);

      spyApi.fetchClassificationRules
        .mockReset()
        .mockResolvedValueOnce([
          {
            id: 111,
            resultTestCode: '200C',
            tier: 2,
            priority: 2,
          },
          {
            id: 112,
            resultTestCode: '200C',
            tier: 3,
            priority: 3,
          },
        ] as IClassificationRule[])
        .mockResolvedValueOnce([
          {
            id: 113,
            resultTestCode: '200H',
            tier: 2,
            priority: 2,
          },
          {
            id: 114,
            resultTestCode: '200H',
            tier: 3,
            priority: 3,
          },
        ] as IClassificationRule[]);

      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValueOnce(2).mockResolvedValueOnce(0);

      const createAlertSpy = spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: '1',
        accessionNumber: '2',
        orderTestCode: '3',
      } as IAlertDataWithResults);

      const resultItems = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200C',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200H',
          testCategory: 'MICRO',
        },
      ] as ResultDataDTO[];

      // when
      await tierClassificationFunction(context, resultItems);

      // then

      const expectedReasoningSteps = [
        'Evaluating subtest 200C with rules: 111 (tier 2), 112 (tier 3).',
        'Subtest 200C has Computed Tier 2.',
        'Evaluating subtest 200H with rules: 113 (tier 2), 114 (tier 3).',
        'Subtest 200H does not have Computed Tier.',
        'Highest Tier is 2.',
        'Alert classified as Tier 2.',
      ];

      expect(createAlertSpy).toHaveBeenCalledTimes(1);
      expect(createAlertSpy).toHaveBeenCalledWith([
        {
          tier: 2,
          requisitionId: '1',
          accessionNumber: '2',
          orderTestCode: '3',
          callBackByTime: '2020-04-01 10:30:00',
          tags: [],
          classificationReason: expectedReasoningSteps.join(' '),
          alertType: AlertTypesEnum.NORMAL,
          hlabFacilityAccountNumber: '71662E',
          hlabFacilityNumber: '123',
        },
      ]);
    });
  });

  describe('Result groups handling', () => {
    describe('Microbiology tests MUST be grouped', () => {
      it('should call createAlert only once', async () => {
        // given

        spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
          intExtStudy: 'E',
          location: 'E',
          hlabNum: '123',
          facilityNum: '71662',
        } as IFacilityDetails);

        jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(0);
        jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(2);
        jest.spyOn(tags, 'computeTags').mockReturnValue([]);

        spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}] as IClassificationRule[]);

        jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

        jest
          .spyOn(rulesParser, 'getSubtestClassification')
          .mockReset()
          .mockResolvedValueOnce(2)
          .mockResolvedValueOnce(3);

        const createAlertSpy = spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

        jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
          requisitionId: '1',
          accessionNumber: '2',
          orderTestCode: '3',
        } as IAlertDataWithResults);

        const resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            orderTestCode: '750',
            resultTestCode: '750R',
            testCategory: 'MICRO',
          },
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            orderTestCode: '750',
            resultTestCode: '750D',
            testCategory: 'MICRO',
          },
        ] as ResultDataDTO[];

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createAlertSpy).toHaveBeenCalledTimes(1);
        expect(createAlertSpy).toHaveBeenCalledWith([
          {
            tier: 2,
            requisitionId: '1',
            accessionNumber: '2',
            orderTestCode: '3',
            callBackByTime: `2020-04-01 10:30:00`,
            tags: [],
            classificationReason: expect.any(String),
            alertType: AlertTypesEnum.NORMAL,
            hlabFacilityAccountNumber: '71662E',
            hlabFacilityNumber: '123',
          },
        ]);
      });
    });

    describe('Other tests MUST NOT be grouped', () => {
      it('should call createAlert for each subtest', async () => {
        // given

        spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
          intExtStudy: 'E',
          hlabNum: '123',
          location: 'E',
          facilityNum: '71662',
        } as IFacilityDetails);

        jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(0);
        jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(2);
        jest.spyOn(tags, 'computeTags').mockReturnValue([]);

        spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}] as IClassificationRule[]);

        jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

        jest
          .spyOn(rulesParser, 'getSubtestClassification')
          .mockReset()
          .mockResolvedValueOnce(2)
          .mockResolvedValueOnce(3);

        const createAlertSpy = spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

        jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
          requisitionId: 'REQ1',
          accessionNumber: 'ACC2',
          orderTestCode: '200',
        } as IAlertDataWithResults);

        const resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
          },
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200H',
            testCategory: 'HEMA',
          },
        ] as ResultDataDTO[];

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createAlertSpy).toHaveBeenCalledTimes(1);

        expect(createAlertSpy).toHaveBeenCalledWith([
          {
            tier: 2,
            requisitionId: 'REQ1',
            accessionNumber: 'ACC2',
            orderTestCode: '200',
            tags: [],
            classificationReason: expect.any(String),
            callBackByTime: '2020-04-01 10:30:00',
            alertType: AlertTypesEnum.NORMAL,
            hlabFacilityAccountNumber: '71662E',
            hlabFacilityNumber: '123',
          },
          {
            tier: 3,
            requisitionId: 'REQ1',
            accessionNumber: 'ACC2',
            orderTestCode: '200',
            tags: [],
            classificationReason: expect.any(String),
            callBackByTime: '2020-04-01 10:30:00',
            alertType: AlertTypesEnum.NORMAL,
            hlabFacilityAccountNumber: '71662E',
            hlabFacilityNumber: '123',
          },
        ]);
      });
    });
  });

  describe('Custom Tier Handling', () => {
    let resultItems = [];

    beforeEach(() => {
      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'E',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      jest.spyOn(tags, 'computeTags').mockReturnValue(['Paged', 'Custom']);
      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}, {}, {}] as IClassificationRule[]);
      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: '1',
        accessionNumber: '2',
        orderTestCode: '3',
      } as IAlertDataWithResults);
    });

    describe('Custom Alert', () => {
      it('should classify as Tier 2 if computed tier is lower', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });

      it('should classify as Tier 1 if computed Tier is higher', async () => {
        // given

        const computedTier = 1;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });
    });

    describe('Custom Exception', () => {
      it('should classify as Tier 3 if computed tier is lower', async () => {
        // given

        const expectedTier = 3;
        const computedTier = 4;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });

      it('should classify as highest Tier otherwise', async () => {
        // given

        const computedTier = 2;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });
    });
  });

  describe('Corrected Alert Type Handling', () => {
    let resultItems = [];

    beforeEach(() => {
      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'E',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      jest.spyOn(tags, 'computeTags').mockReturnValue(['Paged', 'Custom']);
      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}, {}, {}] as IClassificationRule[]);
      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: '1',
        accessionNumber: '2',
        orderTestCode: '3',
      } as IAlertDataWithResults);
    });

    it('should create alert with AlertType = corrected', async () => {
      // given
      resultItems = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200C',
          testCategory: 'HEMA',
          resultComment: 'The previously reported result of 11.9 was corrected to 3.0 on 09/17/20 09:25.',
        },
      ] as ResultDataDTO[];

      jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(2);

      // when
      await tierClassificationFunction(context, resultItems);

      // then

      expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
      expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
        expect.objectContaining({
          alertType: AlertTypesEnum.CORRECTED,
        }),
      ]);
    });
  });

  describe('After classification', () => {
    let payload: any[];

    beforeEach(() => {
      // given

      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'I',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      jest.spyOn(tags, 'computeTags').mockReturnValue(['Paged', 'Custom']);
      jest.spyOn(rulesParser, 'getSubtestClassification').mockResolvedValue(0);
      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}, {}, {}] as IClassificationRule[]);
      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);
      jest
        .spyOn(rulesParser, 'getSubtestClassification')
        .mockReset()
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(2);

      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 999, tier: 1 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: '1',
        accessionNumber: '2',
        orderTestCode: '3',
      } as IAlertDataWithResults);

      payload = [
        {
          hlabNumber: 'A123',
          eastWestFlag: 'SE',
          resultTestCode: '200C',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: 'A123',
          eastWestFlag: 'SE',
          resultTestCode: '200D',
          testCategory: 'MICRO',
        },
        {
          hlabNumber: 'A123',
          eastWestFlag: 'SE',
          resultTestCode: '200E',
          testCategory: 'MICRO',
        },
      ] as ResultDataDTO[];
    });

    it('Should send data to immediate report SB topic', async () => {
      // given
      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'E',
        hlabNum: 'A101937',
        facilityNum: '71662',
        facilityName: 'Facility not on File Account',
        location: 'E',
      } as IFacilityDetails);
      spyBus.sendToServiceBusTopic.mockReset();
      spyBus.sendToServiceBusQueue.mockReset();

      // when
      await tierClassificationFunction(context, payload as ResultDataDTO[]);

      // then
      expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(spyBus.sendToServiceBusQueue).toHaveBeenCalledTimes(1);

      expect(spyBus.sendToServiceBusTopic).toHaveBeenCalledWith('report-immediate-queue', {
        id: 999,
        hlabNum: 'A101937',
      });

      expect(spyBus.sendToServiceBusQueue).toHaveBeenCalledWith('report-summary-queue', {
        id: 999,
        hlabNum: 'A101937',
      });
    });

    it('should NOT generate pdf or send fax if Patient Type = SF', async () => {
      // given

      spyBus.sendToServiceBusTopic.mockReset();
      spyBus.sendToServiceBusQueue.mockReset();
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(PatientTypeEnum.SF);

      // when
      await tierClassificationFunction(context, payload as ResultDataDTO[]);

      // then
      expect(spyBus.sendToServiceBusQueue).toHaveBeenCalledTimes(0);
    });

    it('should NOT generate pdf or send fax if Tier != 1 or 2', async () => {
      // given

      spyBus.sendToServiceBusTopic.mockReset();
      spyBus.sendToServiceBusQueue.mockReset();
      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 999, tier: 1 }] as IAlertDTO[]);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(PatientTypeEnum.SF);

      // when
      await tierClassificationFunction(context, payload as ResultDataDTO[]);

      // then
      expect(spyBus.sendToServiceBusQueue).toHaveBeenCalledTimes(0);
    });

    it('should NOT send data to summary report if logic function returns false', async () => {
      // given

      spyBus.sendToServiceBusTopic.mockReset();
      spyBus.sendToServiceBusQueue.mockReset();
      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 1 }] as IAlertDTO[]);
      shouldBeIncludedInSummaryReport.mockReset().mockReturnValue(false);

      // when
      await tierClassificationFunction(context, payload as ResultDataDTO[]);

      // then

      expect(spyBus.sendToServiceBusQueue).not.toHaveBeenCalled();
    });

    it('should send data to summary report if logic function returns true', async () => {
      // given

      spyBus.sendToServiceBusTopic.mockReset();
      spyBus.sendToServiceBusQueue.mockReset();
      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 1 }] as IAlertDTO[]);
      shouldBeIncludedInSummaryReport.mockReset().mockReturnValue(true);

      // when
      await tierClassificationFunction(context, payload as ResultDataDTO[]);

      // then

      expect(spyBus.sendToServiceBusQueue).toHaveBeenCalledTimes(1);
    });
  });

  describe('House Problem Account', () => {
    it('should use House Problem Account if original facility not found', async () => {
      // given

      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'E',
        hlabNum: 'A101937',
        facilityNum: '71662',
        facilityName: 'Facility not on File Account',
        location: 'E',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(0);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(2);
      jest.spyOn(tags, 'computeTags').mockReturnValue([]);

      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}] as IClassificationRule[]);

      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValueOnce(2);

      const createAlertSpy = spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: 'REQ1',
        accessionNumber: 'ACC2',
        orderTestCode: '200',
      } as IAlertDataWithResults);

      const resultItems = [
        {
          hlabNumber: '123',
          eastWestFlag: 'SE',
          resultTestCode: '200C',
          testCategory: 'HEMA',
        },
      ] as ResultDataDTO[];

      // when
      await tierClassificationFunction(context, resultItems);

      // then

      expect(createAlertSpy).toHaveBeenCalledTimes(1);

      expect(createAlertSpy).toHaveBeenCalledWith([
        {
          hlabFacilityNumber: 'A101937',
          hlabFacilityAccountNumber: '71662E',
          tier: 2,
          requisitionId: 'REQ1',
          accessionNumber: 'ACC2',
          orderTestCode: '200',
          tags: [],
          classificationReason: expect.any(String),
          callBackByTime: '2020-04-01 10:30:00',
          alertType: AlertTypesEnum.NORMAL,
        },
      ]);
    });
  });
});
