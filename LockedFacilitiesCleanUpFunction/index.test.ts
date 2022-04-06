import { Context } from '@azure/functions';
import moment from 'moment-timezone';
import * as apiClient from '../services/api-client';
import { ILockedFacilityDTO } from '../types';
import { LabLocationEnum } from '../types/LabLocationEnum';
import lockedFacilitiesCleanUp from './index';

describe('Function: Problem Log Import', () => {
  const expiredLockedFacility: ILockedFacilityDTO = {
    id: 0,
    hlabFacilityNumber: 'A114882',
    labLocation: LabLocationEnum.E,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(6, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const expiredLockedFacility2: ILockedFacilityDTO = {
    id: 1,
    hlabFacilityNumber: 'A114882',
    labLocation: LabLocationEnum.E,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(10, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const activeLockedFacility: ILockedFacilityDTO = {
    id: 2,
    hlabFacilityNumber: 'A114882',
    labLocation: LabLocationEnum.E,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(2, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const activeLockedFacility2: ILockedFacilityDTO = {
    id: 3,
    hlabFacilityNumber: 'A114882',
    labLocation: LabLocationEnum.E,
    checkedOutBy: 'John Doe',
    checkedOutDateTime: '2021-01-18 09:59:55.4730000 -05:00',
    userId: '0',
    lastActiveDateTime: moment.utc().add(4, 'minutes').format('YYYY-MM-DD HH:mm:ss Z'),
  };

  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  jest.mock('process');

  const spyApi = {
    fetchAllLockedFacilities: jest.spyOn(apiClient, 'fetchAllLockedFacilities'),
    removeLockedFacilityById: jest.spyOn(apiClient, 'removeLockedFacilityById'),
  };

  beforeEach(() => {
    spyApi.fetchAllLockedFacilities.mockReset();
    spyApi.removeLockedFacilityById.mockReset();
  });

  describe('If locked facility is expired', () => {
    it('should delete any expired locked facility', async () => {
      // given
      spyApi.fetchAllLockedFacilities.mockResolvedValue([
        expiredLockedFacility,
        expiredLockedFacility2,
        activeLockedFacility,
        activeLockedFacility2,
      ]);
      spyApi.removeLockedFacilityById.mockResolvedValue({ status: 'deleted' });

      const payload = {
        input: '9/10/2020',
      };

      // when
      await lockedFacilitiesCleanUp(context, payload);

      // then
      expect(spyApi.fetchAllLockedFacilities).toHaveBeenCalledTimes(1);
      expect(spyApi.removeLockedFacilityById).toHaveBeenCalledTimes(2);
      expect(spyApi.removeLockedFacilityById).toHaveBeenCalledWith(0);
      expect(spyApi.removeLockedFacilityById).toHaveBeenCalledWith(1);
    });
  });
});
