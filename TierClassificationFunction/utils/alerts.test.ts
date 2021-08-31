import * as apiClient from '../../services/api-client';
import { getAlertDataWithTestResults } from '../../test-data/alerts';
import {
  IAlertDataWithResults,
  IAlertDTO,
  IAlertHistoryItemDTO,
  IFacilityDetails,
  IIdentifiedAlertDataWithResults,
  QueueStatusEnum,
} from '../../types';
import * as alertUtilsModule from '../../utils/alerts';
import { PatientTypeEnum } from '../types';
import {
  applyTier1Exception,
  createAlertHistoryItem,
  groupOrderedAlertChangesByIdentifiers,
  shouldBeIncludedInSummaryReport,
} from './alerts';
import * as callbackTimeUtils from './callback-time/compute-callback-time';

describe('Tier Classification / Utils / Alerts', () => {
  const spyApi = {
    getExistingAlert: jest.spyOn(apiClient, 'searchExistingAlert').mockResolvedValue(null),
    createOrReplaceAlerts: jest.spyOn(apiClient, 'createOrReplaceAlerts').mockResolvedValue([]),
    createAlertHistoryItem: jest
      .spyOn(apiClient, 'createAlertHistoryItem')
      .mockResolvedValue({} as IAlertHistoryItemDTO),
  };

  jest.spyOn(callbackTimeUtils, 'computeCallbackTime').mockResolvedValue('2021-03-02T12:11:00.000Z');

  describe('Method: createAlertHistoryItem()', () => {
    it('should sent proper data to API', async () => {
      // given
      const alertId = 118;
      spyApi.createAlertHistoryItem.mockReset();

      // when
      await createAlertHistoryItem(alertId);

      // then
      expect(spyApi.createAlertHistoryItem).toHaveBeenCalledTimes(1);
      expect(spyApi.createAlertHistoryItem).toHaveBeenCalledWith({
        alertId,
        user: 'System',
        contactName: null,
        userNotes: null,
        callBackByTime: null,
        queueStatus: 3,
        queueStatusReason: 9,
      });
    });
  });

  describe('Method: applyTier1Exception()', () => {
    const patientType = 3;
    const facility = {
      hlabNum: 'A100200',
    } as IFacilityDetails;

    const baseAlert = {
      requisitionId: 'QS0303A',
      patientId: '8000900',
      orderTestCode: '123',
    } as IAlertDataWithResults;

    describe('If test code is not in exception list', () => {
      it('should return given alert as-is', async () => {
        // when
        const output = await applyTier1Exception(baseAlert, patientType, facility);

        // then
        expect(output).toEqual(baseAlert);
      });
    });

    describe('If Alert if not Tier 1', () => {
      it('should return given alert as-is', async () => {
        // given

        const alert = {
          ...baseAlert,
          orderTestCode: '777',
          tier: 2,
        };

        // when
        const output = await applyTier1Exception(alert, patientType, facility);

        // then
        expect(output).toEqual(alert);
      });
    });

    describe('If TestCode is listed and Alert is tier 1', () => {
      it('should fetch existing alert', async () => {
        // given

        const alert = {
          ...baseAlert,
          orderTestCode: '777',
          tier: 1,
          orderMethod: 'MICRO',
        };

        spyApi.getExistingAlert.mockReset();

        // when
        await applyTier1Exception(alert, patientType, facility);

        // then
        expect(spyApi.getExistingAlert).toHaveBeenCalledTimes(1);
        expect(spyApi.getExistingAlert).toHaveBeenCalledWith(alert);
      });

      describe('If no existing alert found', () => {
        it('should return alert as-is', async () => {
          // given

          const alert = {
            ...baseAlert,
            orderTestCode: '777',
            tier: 1,
            orderMethod: 'MICRO',
          };

          spyApi.getExistingAlert.mockReset().mockResolvedValue(null);

          // when
          const output = await applyTier1Exception(alert, patientType, facility);

          // then
          expect(output).toEqual(alert);
        });
      });

      describe('If existing alert is found', () => {
        describe('If existing alert is DONE', () => {
          it('should downgrade to Tier 2 and recompute callback time', async () => {
            // given

            const alert = {
              ...baseAlert,
              orderTestCode: '777',
              tier: 1,
              orderMethod: 'MICRO',
            };

            const existingAlert = {
              id: 123,
              tags: [],
              tier: 1,
              queueStatus: QueueStatusEnum.DONE,
              callBackByTime: '2021-03-01T15:30:00.000Z',
            } as IAlertDTO;

            spyApi.getExistingAlert.mockReset().mockResolvedValue(existingAlert);

            // when
            const output = await applyTier1Exception(alert, patientType, facility);

            // then
            expect(output).toEqual({
              ...alert,
              tier: 2,
              queueStatus: QueueStatusEnum.CALL,
              callBackByTime: '2021-03-02T12:11:00.000Z',
            });
          });
        });

        describe('If existing alert is NOT DONE', () => {
          it('should keep its existing status and callback time', async () => {
            // given

            const alert = {
              ...baseAlert,
              orderTestCode: '777',
              tier: 1,
              orderMethod: 'MICRO',
            };

            const existingAlert = {
              id: 123,
              tags: [],
              queueStatus: QueueStatusEnum.CALLBACK,
              callBackByTime: '2021-03-01T15:30:00.000Z',
            } as IAlertDTO;

            spyApi.getExistingAlert.mockReset().mockResolvedValue(existingAlert);

            // when
            const output = await applyTier1Exception(alert, patientType, facility);

            // then
            expect(output).toEqual({
              ...alert,
              tier: 1,
              queueStatus: QueueStatusEnum.CALLBACK,
              callBackByTime: '2021-03-01T15:30:00.000Z',
            });
          });
        });
      });
    });
  });

  describe('Method: shouldBeIncludedInSummaryReport()', () => {
    it('should return false if patient type is SF', () => {
      // given

      const alert = { id: 123 } as IAlertDTO;
      const patientType = PatientTypeEnum.SF;

      // when
      const output = shouldBeIncludedInSummaryReport(alert, patientType);

      // then
      expect(output).toBeFalsy();
    });

    it('should return false for Tier 3 covid results', () => {
      // given

      const alert = {
        id: 123,
        orderTestCode: '8410',
        tier: 3,
      } as IAlertDTO;
      const patientType = PatientTypeEnum.AC;

      // when
      const output = shouldBeIncludedInSummaryReport(alert, patientType);

      // then
      expect(output).toBeFalsy();
    });

    it('should return false for Tier 4 covid results', () => {
      // given

      const alert = {
        id: 123,
        orderTestCode: '8410',
        tier: 4,
      } as IAlertDTO;
      const patientType = PatientTypeEnum.AC;

      // when
      const output = shouldBeIncludedInSummaryReport(alert, patientType);

      // then
      expect(output).toBeFalsy();
    });

    it('should return true for other cases', () => {
      // given

      const alert = {
        id: 123,
        orderTestCode: '777',
        tier: 2,
      } as IAlertDTO;
      const patientType = PatientTypeEnum.AC;

      // when
      const output = shouldBeIncludedInSummaryReport(alert, patientType);

      // then
      expect(output).toBeTruthy();
    });
  });

  describe('groupOrderedAlertChangesByIdentifiers()', () => {
    const getAlertUniqueKeySpy = jest.spyOn(alertUtilsModule, 'getAlertUniqueKey');

    afterAll(() => {
      getAlertUniqueKeySpy.mockRestore();
    });
    it('should return arrays with for each array, only one instance of a given alert', () => {
      const identifiedAlerts: IIdentifiedAlertDataWithResults[] = [];
      for (let i = 0; i < 20; i++) {
        const alertInstance: IIdentifiedAlertDataWithResults = {
          ...getAlertDataWithTestResults(),
          reportNotes: i.toString(), // a discriminant property to check in return value
          key: i.toString(),
        };
        const alert2ndChange: IIdentifiedAlertDataWithResults = {
          ...getAlertDataWithTestResults(),
          reportNotes: `2nd${i}`, // a discriminant property to check in return value
          key: i.toString(),
        };
        // because 2 entries
        getAlertUniqueKeySpy.mockReturnValueOnce(i.toString()).mockReturnValueOnce(i.toString());
        // just create 2 reference to the same alert simulating ordered (considered as) time series entries
        // insert at the begining to make sure the default inversed increment order is not set by the function
        identifiedAlerts.unshift(alertInstance, alert2ndChange);
      }
      const groupedAlerts = groupOrderedAlertChangesByIdentifiers(identifiedAlerts);
      expect(groupedAlerts.length).toBe(2);
      for (let i = 0; i < 20; i++) {
        // the initial order is not respected, only the chronology for the same alert
        expect(groupedAlerts[0].some((alert) => alert.reportNotes === i.toString())).toBe(true);
        expect(groupedAlerts[1].some((alert) => alert.reportNotes === `2nd${i}`)).toBe(true);
      }
    });
  });
});
