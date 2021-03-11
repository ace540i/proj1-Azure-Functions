import { IAlertDTO } from '../../types';
import { hasAlertChanged } from './functions';

describe('HandleCorrectedResult / utils / functions', () => {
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
