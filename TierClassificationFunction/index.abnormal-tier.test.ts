import { Context } from '@azure/functions';
import tierClassificationFunction from './index';
import * as apiClient from '../services/api-client';
import * as enumMappers from './utils/enum-mappers';
import * as tags from './utils/tags';
import * as serviceBus from '../utils/serviceBus';
import { IClassificationRule, IEngineRule } from './types';
import * as rulesHelpers from './utils/rules';
import * as classification from './utils/classification';
import * as alertMapper from './utils/mapper-ac-alert';
import { AlertTypesEnum, IAlertDataWithResults, IAlertDTO } from '../types';
import { IFacilityDetails } from '../types/IFacilityDetails';
import * as alertUtils from './utils/alerts';
import * as callBackTime from './utils/callback-time/compute-callback-time';

describe('Function: Abnormal Tier Classification', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  const spyApi = {
    fetchFacilityDetailByLocation: jest.spyOn(apiClient, 'fetchFacilityDetailByLocation'),
    fetchClassificationRules: jest.spyOn(apiClient, 'fetchClassificationRules'),
    createAlert: jest.spyOn(apiClient, 'createAlert').mockResolvedValue({} as IAlertDTO),
  };

  const spyBus = {
    sendToServiceBusTopic: jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null),
  };

  const createOrUpdateSpy = jest.spyOn(alertUtils, 'pushAlertToPlac');

  jest.spyOn(callBackTime, 'computeCallbackTime').mockReturnValue('2020-04-01 10:30:00');

  describe('Abnormal Tier Handling', () => {
    let resultItems = [];

    beforeEach(() => {
      spyApi.fetchFacilityDetailByLocation.mockResolvedValue({
        intExtStudy: 'E',
      } as IFacilityDetails);

      jest.spyOn(enumMappers, 'getFacilityTypeValue').mockReturnValue(2);
      jest.spyOn(enumMappers, 'getPatientTypeValue').mockReturnValue(3);
      //jest.spyOn(tags, 'computeTags').mockReturnValue(['External', 'Custom']);
      spyApi.fetchClassificationRules.mockReset().mockResolvedValue([{}, {}, {}] as IClassificationRule[]);
      jest.spyOn(rulesHelpers, 'formatClassificationRuleForEngine').mockReturnValue({} as IEngineRule);

      createOrUpdateSpy.mockReset();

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
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AA',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('1.2 - should classify as ABNORMAL Tier 2 if computed tier from Custom Exception is lower', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'AA',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('1.3 - should classify as ABNORMAL Tier 1 if computed tier from rules engine is 1', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 1;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AA',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: normalTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('1.4 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 2;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AA',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('1.5 - should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is same and ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'AA',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });
    });

    describe('2 Abnormal Alert - AL', () => {
      it('2.1 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('2.2 - should classify as ABNORMAL Tier 2 if computed tier from Custom Exception is lower', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'AL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('2.3 - should classify as ABNORMAL Tier 1 if computed tier from rules engine is 1', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 1;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('2.4 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 2;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('2.5 - should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is same and ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'AL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });
    });

    describe('3 Abnormal Alert - AH', () => {
      it('3.1 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('3.2 - should classify as ABNORMAL Tier 2 if computed tier from Custom Exception is lower', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'AH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('3.3 - should classify as ABNORMAL Tier 1 if computed tier from rules engine is 1', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 1;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('3.4 - should classify as ABNORMAL Tier 2 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const computedTier = 2;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'AH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('3.5 - should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is same and ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'AH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });
    });

    describe('4 Abnormal Alert - EL', () => {
      it('4.1 should classify as ABNORMAL Tier 3 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 3;
        const computedTier = 4;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('4.2 should classify as ABNORMAL Tier if computed tier from rules engine is higher than ABNORMAL', async () => {
        // given

        const abnormalTier = 3;
        const normalTier = 2;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: normalTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('4.3 should classify as ABNORMAL Tier 3 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const abnormalTier = 3;
        const computedTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('4.4 should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is higher than ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'EL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('4.5 should classify as ABNORMAL Tier 3 if computed tier from Custom Exception is same and ABNORMAL', async () => {
        // given

        const expectedTier = 3;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'EL',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });
    });

    describe('5 Abnormal Alert - EH', () => {
      it('5.1 should classify as ABNORMAL Tier 3 if computed tier from rules engine is lower', async () => {
        // given

        const expectedTier = 3;
        const computedTier = 4;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('5.2 should classify as ABNORMAL Tier if computed tier from rules engine is higher than ABNORMAL', async () => {
        // given

        const abnormalTier = 3;
        const normalTier = 2;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: normalTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('5.3 should classify as ABNORMAL Tier 3 if computed tier from rules engine is same as ABNORMAL', async () => {
        // given

        const abnormalTier = 3;
        const computedTier = 3;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories',
            abnormalFlag: 'EH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(computedTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: computedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('5.4 should classify as ABNORMAL Tier 2 if computed tier from Custom Alert is higher than ABNORMAL', async () => {
        // given

        const expectedTier = 2;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Alert',
            abnormalFlag: 'EH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });

      it('5.5 should classify as ABNORMAL Tier 3 if computed tier from Custom Exception is same and ABNORMAL', async () => {
        // given

        const expectedTier = 3;
        const normalTier = 0;

        resultItems = [
          {
            receivingFacility1: 123,
            eastWestFlag: 'SE',
            testCode: '200C',
            orderMethod: 'HEMA',
            resultComments: 'Test performed at Spectra Laboratories\n\nCustom Exception',
            abnormalFlag: 'EH',
          },
        ];

        jest.spyOn(classification, 'getSubtestClassification').mockReset().mockResolvedValue(normalTier);

        // when
        await tierClassificationFunction(context, resultItems);

        // then

        expect(createOrUpdateSpy).toHaveBeenCalledTimes(1);
        expect(createOrUpdateSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            tier: expectedTier,
            alertType: AlertTypesEnum.ABNORMAL,
          }),
        );
      });
    });
  });
});
