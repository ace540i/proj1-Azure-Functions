import moment from 'moment';
import * as apiClient from '../../services/api-client';
import { FacilityTypeEnum, IClassificationRule, PatientTypeEnum, TestStatusEnum } from '../types';
import { cache } from './cache';
import * as operatingHoursModule from './callback-time/get-spectra-operating-hours';
import { tierClassificationCacheManager, TierClassificationCacheManager } from './TierClassificationCacheManager';

let tierClassificationCacheManagerService: TierClassificationCacheManager;
let fetchExceptionRulesSpy: jest.SpyInstance<Promise<IClassificationRule[]>>;
let fetchClassificationRulesSpy: jest.SpyInstance<Promise<IClassificationRule[]>>;
let getOperatingHoursSpy: jest.SpyInstance<Promise<operatingHoursModule.SpectraOpeningHours>>;
jest.mock('./cache', () => ({
  cache: {
    get: jest.fn(),
    set: jest.fn(),
    on: jest.fn(),
  }, // cannot refer external variables (only on function execution)
}));
const mockCacheGet = cache.get as jest.Mock;
const mockCacheSet = cache.set as jest.Mock;
const mockCacheOn = cache.on as jest.Mock;

describe('TierClassificationCacheManager', () => {
  beforeEach(() => {
    tierClassificationCacheManagerService = tierClassificationCacheManager;
    fetchClassificationRulesSpy = jest.spyOn(apiClient, 'fetchAllTestClassificationRules');
    fetchExceptionRulesSpy = jest.spyOn(apiClient, 'fetchAllTestExceptionRules');
    getOperatingHoursSpy = jest.spyOn(operatingHoursModule, 'getSpectraOperatingHours');
  });
  afterEach(() => {
    mockCacheOn.mockClear();
    mockCacheSet.mockClear();
    mockCacheGet.mockClear();
  });
  describe('loadCacheData()', () => {
    it('should fetch data and load the cache', async () => {
      const spectraOperatingHours: operatingHoursModule.SpectraOpeningHours = {
        currentCloseTime: moment().toISOString(),
        nextCloseTime: moment().toISOString(),
        nextOpenTime: moment().toISOString(),
      };
      fetchExceptionRulesSpy.mockResolvedValue([]);
      fetchClassificationRulesSpy.mockResolvedValue([]);
      getOperatingHoursSpy.mockResolvedValue(spectraOperatingHours);
      await tierClassificationCacheManagerService.loadCacheData();
      expect(mockCacheSet).toHaveBeenCalledWith('exception-rules', []);
      expect(mockCacheSet).toHaveBeenCalledWith('classification-rules', []);
      expect(mockCacheSet).toHaveBeenCalledWith(
        `operating-hours-${moment().format('YYYY-MM-DD')}`,
        spectraOperatingHours,
      );
      expect(mockCacheOn).toHaveBeenCalled();
    });
  });

  describe('getCachedOperatingHours()', () => {
    it('should return the cached data', () => {
      const spectraOperatingHours: operatingHoursModule.SpectraOpeningHours = {
        currentCloseTime: moment().toISOString(),
        nextCloseTime: moment().toISOString(),
        nextOpenTime: moment().toISOString(),
      };
      mockCacheGet.mockReturnValue(spectraOperatingHours);
      const cachedOperatingHours = tierClassificationCacheManagerService.getCachedOperatingHours();
      expect(cachedOperatingHours).toEqual(spectraOperatingHours);
    });
  });

  describe('getCachedClassificationRules()', () => {
    const dbRule: IClassificationRule = {
      id: 123,
      codeType: '1',
      facilityType: FacilityTypeEnum.INTERNAL,
      lastUpdatedBy: 'me',
      createdBy: 'test',
      patientType: PatientTypeEnum.CO,
      resultTestCode: 'Y',
      priority: 2,
      testStatus: TestStatusEnum.ACTIVE,
      notes: 'the last one',
      timeCreated: moment().toISOString(),
      lastUpdatedTime: moment().toISOString(),
      ruleJson: JSON.stringify({
        conditions: {},
      }),
      tier: 0,
    };

    it('should call the cache with the right key', () => {
      mockCacheGet.mockReturnValue([dbRule]);
      const cachedClassificationRules = tierClassificationCacheManagerService.getCachedClassificationRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType,
        patientType: dbRule.patientType,
        resultTestCode: dbRule.resultTestCode,
      });
      expect(mockCacheGet.mock.calls[0][0]).toContain('classification-rules');
    });
    it('should return the cached data matching the parameters', () => {
      mockCacheGet.mockReturnValue([dbRule]);
      const cachedClassificationRules = tierClassificationCacheManagerService.getCachedClassificationRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType,
        patientType: dbRule.patientType,
        resultTestCode: dbRule.resultTestCode,
      });
      expect(cachedClassificationRules).toEqual([dbRule]);
    });
    it('should return the cached data matching the parameter with the default facility type (STUDY)', async () => {
      const defalutFacilityTypeRule: IClassificationRule = {
        ...dbRule,
        facilityType: FacilityTypeEnum.STUDY,
      };
      mockCacheGet.mockReturnValue([defalutFacilityTypeRule]);
      const cachedClassificationRules = tierClassificationCacheManagerService.getCachedClassificationRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType, // is not the same as the default but should also match the default one
        patientType: dbRule.patientType,
        resultTestCode: dbRule.resultTestCode,
      });
      expect(cachedClassificationRules).toEqual([defalutFacilityTypeRule]);
    });
    it('should return empty array when no data match the parameters', () => {
      mockCacheGet.mockReturnValue([dbRule]);
      const cachedClassificationRules = tierClassificationCacheManagerService.getCachedClassificationRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType,
        patientType: dbRule.patientType,
        resultTestCode: '-300',
      });
      expect(cachedClassificationRules).toEqual([]);
    });
  });

  describe('getCachedExceptionRules()', () => {
    const dbRule: IClassificationRule = {
      id: 123,
      codeType: '1',
      facilityType: FacilityTypeEnum.INTERNAL,
      lastUpdatedBy: 'me',
      createdBy: 'test',
      patientType: PatientTypeEnum.CO,
      resultTestCode: 'Y',
      priority: 2,
      testStatus: TestStatusEnum.ACTIVE,
      notes: 'the last one',
      timeCreated: moment().toISOString(),
      lastUpdatedTime: moment().toISOString(),
      ruleJson: JSON.stringify({
        conditions: {},
      }),
      tier: 0,
    };
    it('should call the cache with the right key', () => {
      mockCacheGet.mockReturnValue([dbRule]);
      const cachedExceptionRules = tierClassificationCacheManagerService.getCachedExceptionRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType,
        patientType: dbRule.patientType,
        resultTestCode: dbRule.resultTestCode,
      });
      expect(mockCacheGet.mock.calls[0][0]).toContain('exception-rules');
    });
    it('should return the cached data matching the parameters', () => {
      mockCacheGet.mockReturnValue([dbRule]);
      const cachedExceptionRules = tierClassificationCacheManagerService.getCachedExceptionRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType,
        patientType: dbRule.patientType,
        resultTestCode: dbRule.resultTestCode,
      });
      expect(cachedExceptionRules).toEqual([dbRule]);
    });
    it('should return the cached data matching the parameter with the default facility type (STUDY)', async () => {
      const defalutFacilityTypeRule: IClassificationRule = {
        ...dbRule,
        facilityType: FacilityTypeEnum.STUDY,
      };
      mockCacheGet.mockReturnValue([defalutFacilityTypeRule]);
      const cachedExceptionRules = tierClassificationCacheManagerService.getCachedExceptionRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType, // is not the same as the default but should also match the default one
        patientType: dbRule.patientType,
        resultTestCode: dbRule.resultTestCode,
      });
      expect(cachedExceptionRules).toEqual([defalutFacilityTypeRule]);
    });
    it('should return empty array when no data match the parameters', async () => {
      mockCacheGet.mockReturnValue([dbRule]);
      const cachedExceptionRules = tierClassificationCacheManagerService.getCachedExceptionRules({
        codeType: dbRule.codeType,
        facilityType: dbRule.facilityType,
        patientType: dbRule.patientType,
        resultTestCode: '-300',
      });
      expect(cachedExceptionRules).toEqual([]);
    });
  });
});
