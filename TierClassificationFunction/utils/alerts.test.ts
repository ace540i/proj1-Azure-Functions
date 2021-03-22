import {
  IACTestResult,
  IAlertDataWithResults,
  IAlertDTO,
  IAlertHistoryItemDTO,
  ICreateAlertDTO,
  IFacilityDetails,
  ISavedTestResult,
  QueueStatusEnum,
} from '../../types';
import * as apiClient from '../../services/api-client';
import {
  applyTier1Exception,
  createAlertHistoryItem,
  createOrUpdateAlert,
  createOrUpdateTestResult,
  shouldBeIncludedInSummaryReport,
} from './alerts';
import * as callbackTimeUtils from './callback-time/compute-callback-time';
import { PatientTypeEnum } from '../types';

describe('Tier Classification / Utils / Alerts', () => {
  const spyApi = {
    createAlert: jest.spyOn(apiClient, 'createAlert').mockResolvedValue({} as IAlertDTO),
    getExistingAlertForResultCode: jest.spyOn(apiClient, 'getExistingAlertForResultCode').mockResolvedValue(null),
    getExistingAlert: jest.spyOn(apiClient, 'getExistingAlert').mockResolvedValue(null),
    updateAlert: jest.spyOn(apiClient, 'updateAlert'),
    createTestResult: jest.spyOn(apiClient, 'createTestResult').mockResolvedValue({} as ISavedTestResult),
    getExistingTestResult: jest.spyOn(apiClient, 'getExistingTestResult').mockResolvedValue(null),
    updateTestResult: jest.spyOn(apiClient, 'updateTestResult'),
    createAlertHistoryItem: jest
      .spyOn(apiClient, 'createAlertHistoryItem')
      .mockResolvedValue({} as IAlertHistoryItemDTO),
  };

  jest.spyOn(callbackTimeUtils, 'computeCallbackTime').mockResolvedValue('2021-03-02T12:11:00.000Z');

  describe('Method: createOrUpdateAlert()', () => {
    let fakeAlert: ICreateAlertDTO = {} as ICreateAlertDTO;
    const resultTestCode = '200D';

    beforeEach(() => {
      fakeAlert = {
        requisitionId: 'REQ-111',
        accessionNumber: 'ACC-222',
        patientId: 'PAT-333',
        patientName: 'John Doe',
        patientType: 1,
        orderTestCode: '200',
        orderMethod: 'HEMA',
        tier: 2,
      } as ICreateAlertDTO;
    });

    it('should CREATE alert if no existing alert found', async () => {
      // given
      spyApi.createAlert.mockReset();
      spyApi.updateAlert.mockReset();
      spyApi.getExistingAlertForResultCode.mockReset().mockResolvedValue(null);

      // when
      await createOrUpdateAlert(fakeAlert, resultTestCode);

      // then
      expect(spyApi.createAlert).toHaveBeenCalledTimes(1);
      expect(spyApi.createAlert).toHaveBeenCalledWith(expect.objectContaining({ ...fakeAlert }));
      expect(spyApi.updateAlert).not.toHaveBeenCalled();
    });

    it('should UPDATE alert if existing alert found', async () => {
      // given
      spyApi.createAlert.mockReset();
      spyApi.updateAlert.mockReset().mockResolvedValue({} as IAlertDTO);
      spyApi.getExistingAlertForResultCode.mockReset().mockResolvedValue({ id: 123 } as IAlertDTO);

      // when
      await createOrUpdateAlert(fakeAlert, resultTestCode);

      // then
      expect(spyApi.updateAlert).toHaveBeenCalledTimes(1);
      expect(spyApi.updateAlert).toHaveBeenCalledWith(123, expect.objectContaining({ ...fakeAlert }));
      expect(spyApi.createAlert).not.toHaveBeenCalled();
    });
  });

  describe('Method: createOrUpdateTestResult()', () => {
    let fakeTestResult: IACTestResult = {} as IACTestResult;

    beforeEach(() => {
      fakeTestResult = {
        resultTestCode: '777C',
        result: '12',
      } as IACTestResult;
    });

    it('should CREATE TestResult if no existing item found', async () => {
      // given
      spyApi.createTestResult.mockReset();
      spyApi.updateTestResult.mockReset();
      spyApi.getExistingTestResult.mockReset().mockResolvedValue(null);

      const alertId = 654;

      // when
      await createOrUpdateTestResult(alertId, fakeTestResult);

      // then
      expect(spyApi.createTestResult).toHaveBeenCalledTimes(1);
      expect(spyApi.createTestResult).toHaveBeenCalledWith(654, expect.objectContaining({ ...fakeTestResult }));
      expect(spyApi.updateTestResult).not.toHaveBeenCalled();
    });

    it('should UPDATE TestResult if existing alert found', async () => {
      // given
      spyApi.createTestResult.mockReset();
      spyApi.updateTestResult.mockReset();
      spyApi.getExistingTestResult.mockReset().mockResolvedValue({ id: 321 } as ISavedTestResult);

      const alertId = 654;

      // when
      await createOrUpdateTestResult(alertId, fakeTestResult);

      // then
      expect(spyApi.updateTestResult).toHaveBeenCalledTimes(1);
      expect(spyApi.updateTestResult).toHaveBeenCalledWith(321, expect.objectContaining({ ...fakeTestResult }));
      expect(spyApi.createTestResult).not.toHaveBeenCalled();
    });
  });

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
});
