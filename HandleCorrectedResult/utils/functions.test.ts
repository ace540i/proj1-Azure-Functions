import * as apiClient from '../../services/api-client';
import { IAlertDTO, IAlertHistoryItemDTO, ISavedTestResult, QueueStatusEnum, ResultDataDTO } from '../../types';
import * as alertUtils from '../../TierClassificationFunction/utils/alerts';
import * as callbackTimeUtils from '../../TierClassificationFunction/utils/callback-time/compute-callback-time';
import { hasAlertChanged, updateExistingAlert } from './functions';
import { IFacilityDetails } from '../../types/IFacilityDetails';

describe('HandleCorrectedResult / utils / functions', () => {
  describe('Method: updateExistingAlert', () => {
    describe('Special cases', () => {
      describe('Some tests must be updated to Tier 1 only if alerts are still active', () => {
        const newTier = 1;
        const updateAlertSpy = jest.spyOn(apiClient, 'updateAlert').mockResolvedValue({} as IAlertDTO);
        jest.spyOn(callbackTimeUtils, 'computeCallbackTime').mockResolvedValue('2021-03-02T12:11:00.000Z');

        const groupedResults = [
          {
            compoundTestCode: '750',
            testCode: '750A',
          },
        ] as ResultDataDTO[];

        beforeEach(() => {
          updateAlertSpy.mockReset();
          jest.spyOn(apiClient, 'createAlertHistoryItem').mockResolvedValue({} as IAlertHistoryItemDTO);
          jest.spyOn(alertUtils, 'createOrUpdateTestResult').mockResolvedValue({} as ISavedTestResult);
        });

        describe('If an existing alert has been found', () => {
          describe('If existing alert has CALL or CALLBACK status', () => {
            it('should be classified as Tier 1', async () => {
              // given

              const existingAlert = {
                id: 123,
                tags: [],
                queueStatus: QueueStatusEnum.CALLBACK,
                callBackByTime: '2021-03-01T15:30:00.000Z',
              } as IAlertDTO;

              // when
              await updateExistingAlert(existingAlert, newTier, groupedResults, {} as IFacilityDetails, []);

              // then

              // Alert should keep its current queueStatus and callBackTime
              expect(updateAlertSpy).toHaveBeenCalledWith(
                123,
                expect.objectContaining({
                  tier: 1,
                  queueStatus: QueueStatusEnum.CALLBACK,
                  callBackByTime: '2021-03-01T15:30:00.000Z',
                }),
              );
            });
          });

          describe('If existing alert has DONE status', () => {
            it('should be updated to Tier 2', async () => {
              // given

              const existingAlert = {
                id: 123,
                tags: [],
                tier: 1,
                queueStatus: QueueStatusEnum.DONE,
                callBackByTime: '2021-03-01T15:30:00.000Z',
              } as IAlertDTO;

              // when
              await updateExistingAlert(existingAlert, newTier, groupedResults, {} as IFacilityDetails, []);

              // then

              // We must update status to CALL and compute new callBackTime

              expect(updateAlertSpy).toHaveBeenCalledWith(
                123,
                expect.objectContaining({
                  tier: 2,
                  queueStatus: QueueStatusEnum.CALL,
                  callBackByTime: '2021-03-02T12:11:00.000Z',
                }),
              );
            });
          });
        });
      });
    });
  });

  describe('Method: hasAlertChanged', () => {
    it('should return true if alerts are not equal', () => {
      // given

      const existingAlert = {
        id: 8674,
        tier: 2,
        callBackByTime: '2021-03-03 03:30:00.0000000 +00:00',
        queueStatus: 2,
      } as IAlertDTO;

      const newAlert = {
        id: 8674,
        tier: 1,
        callBackByTime: '2021-03-02 17:30:00.0000000 +00:00',
        queueStatus: 0,
      } as IAlertDTO;

      // when
      const output = hasAlertChanged(existingAlert, newAlert);

      // then
      expect(output).toBe(true);
    });

    it('should return false if alerts are equal', () => {
      // given

      const existingAlert = {
        id: 8674,
        tier: 2,
        callBackByTime: '2021-03-03 03:30:00.0000000 +00:00',
        queueStatus: 0,
      } as IAlertDTO;

      const newAlert = {
        id: 8674,
        tier: 2,
        callBackByTime: '2021-03-03 03:30:00.0000000 +00:00',
        queueStatus: 0,
      } as IAlertDTO;

      // when
      const output = hasAlertChanged(existingAlert, newAlert);

      // then
      expect(output).toBe(false);
    });
  });
});
