import { Context } from '@azure/functions';
import tierClassificationFunction from './index';
import * as apiClient from '../services/api-client';
import * as enumMappers from './utils/enum-mappers';
import * as serviceBus from '../utils/serviceBus';
import { IClassificationRule, IEngineRule } from './types';
import * as rulesHelpers from './utils/classification/rules';
import * as rulesParser from './utils/classification/rules-parser';
import * as alertMapper from './utils/mapper-ac-alert';
import { AlertTypesEnum, IAlertDataWithResults, IAlertDTO, IFacilityDetails, ResultDataDTO } from '../types';
import * as callBackTime from './utils/callback-time/compute-callback-time';

describe('Function: Abnormal Tier Classification', () => {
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
    logException: jest.spyOn(apiClient, 'logException').mockResolvedValue(),
    createOrReplaceAlerts: jest.spyOn(apiClient, 'createOrReplaceAlerts').mockResolvedValue([]),
    createOrReplaceTestResults: jest.spyOn(apiClient, 'createOrReplaceTestResults').mockResolvedValue([]),
  };

  jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);
  jest.spyOn(serviceBus, 'sendToServiceBusQueue').mockResolvedValue(null);

  jest.spyOn(callBackTime, 'computeCallbackTime').mockResolvedValue('2020-04-01 10:30:00');

  describe('Abnormal Tier Handling', () => {
    let resultItems: ResultDataDTO[] = [];

    beforeEach(() => {
      spyApi.getFacilityByHlabNumAndAccountNum.mockResolvedValue({
        intExtStudy: 'E',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}, {}, {}] as IClassificationRule[]);
      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      spyApi.createOrReplaceAlerts.mockReset().mockResolvedValue([{ id: 123 }] as IAlertDTO[]);

      jest.spyOn(alertMapper, 'createAlertObjectFromResultItem').mockReturnValue({
        requisitionId: '1',
        accessionNumber: '2',
        orderTestCode: '3',
      } as IAlertDataWithResults);
    });

    describe('1 - Abnormal Alert - AA', () => {
      it('1.1 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AA',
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

      it('1.2 - should classify as ABNORMAL Tier 2 if computed tier from Custom Exception is lower', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'AA',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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

      it('1.3 - should classify as ABNORMAL Tier 1 if computed tier from rules engine is 1', async () => {
        // given

        const normalTier = 1;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AA',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: normalTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });

      it('1.4 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const computedTier = 2;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AA',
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

      it('1.5 - should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is same and ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'AA',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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
    });

    describe('2 Abnormal Alert - AL', () => {
      it('2.1 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AL',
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

      it('2.2 - should classify as ABNORMAL Tier 2 if computed tier from Custom Exception is lower', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'AL',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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

      it('2.3 - should classify as ABNORMAL Tier 1 if computed tier from rules engine is 1', async () => {
        // given

        const computedTier = 1;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AL',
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

      it('2.4 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const computedTier = 2;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AL',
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

      it('2.5 - should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is same and ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'AL',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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
    });

    describe('3 Abnormal Alert - AH', () => {
      it('3.1 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AH',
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

      it('3.2 - should classify as ABNORMAL Tier 2 if computed tier from Custom Exception is lower', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'AH',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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

      it('3.3 - should classify as ABNORMAL Tier 1 if computed tier from rules engine is 1', async () => {
        // given

        const computedTier = 1;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AH',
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

      it('3.4 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const computedTier = 2;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AH',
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

      it('3.5 - should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is same and ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'AH',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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
    });

    describe('4 Abnormal Alert - EL', () => {
      it('4.1 should classify as ABNORMAL Tier 3 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 3;
        const computedTier = 4;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EL',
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

      it('4.2 should classify as ABNORMAL Tier if computed tier from rules engine is higher than ABNORMAL', async () => {
        // given

        const normalTier = 2;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EL',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: normalTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });

      it('4.3 should classify as ABNORMAL Tier 3 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const computedTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EL',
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

      it('4.4 should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is higher than ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'EL',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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

      it('4.5 should classify as ABNORMAL Tier 3 if computed tier from Custom Exception is same and ABNORMAL', async () => {
        // given

        const expectedTier = 3;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'EL',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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
    });

    describe('5 Abnormal Alert - EH', () => {
      it('5.1 should classify as ABNORMAL Tier 3 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 3;
        const computedTier = 4;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EH',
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

      it('5.2 should classify as ABNORMAL Tier if computed tier from rules engine is higher than ABNORMAL', async () => {
        // given

        const normalTier = 2;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EH',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledTimes(1);
        expect(spyApi.createOrReplaceAlerts).toHaveBeenCalledWith([
          expect.objectContaining({
            tier: normalTier,
            alertType: AlertTypesEnum.NORMAL,
          }),
        ]);
      });

      it('5.3 should classify as ABNORMAL Tier 3 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const computedTier = 3;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EH',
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

      it('5.4 should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is higher than ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'EH',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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

      it('5.5 should classify as ABNORMAL Tier 3 if computed tier from Custom Exception is same and ABNORMAL', async () => {
        // given

        const expectedTier = 3;
        const normalTier = 0;

        resultItems = [
          {
            hlabNumber: '123',
            eastWestFlag: 'SE',
            resultTestCode: '200C',
            testCategory: 'HEMA',
            resultComment: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'EH',
          },
        ] as ResultDataDTO[];

        jest.spyOn(rulesParser, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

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
    });
  });
});
