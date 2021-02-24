import { IACTestResult, IAlertDTO, IAlertHistoryItemDTO, ICreateAlertDTO, ISavedTestResult } from '../../types';
import * as apiClient from '../../services/api-client';
import { createAlertHistoryItem, createOrUpdateAlert, createOrUpdateTestResult } from './alerts';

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
      spyApi.updateAlert.mockReset();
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
});
