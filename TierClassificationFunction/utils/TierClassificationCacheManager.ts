import { Context } from '@azure/functions';
import moment from 'moment';
import { fetchAllTestClassificationRules, fetchAllTestExceptionRules } from '../../services/api-client';
import { FacilityTypeEnum, IClassificationRule } from '../types';
import { cache, ITierClassificationCacheManager, RuleCacheParameters } from './cache';
import { getSpectraOperatingHours, SpectraOpeningHours } from './callback-time/get-spectra-operating-hours';

const EXCEPTION_RULES_CACHE_KEY = 'exception-rules';
const CLASSIFICATION_RULES_CACHE_KEY = 'classification-rules';
const OPERATING_HOURS_PREFIX = 'operating-hours';

const operatingHoursCacheKey = () => `${OPERATING_HOURS_PREFIX}-${moment().format('YYYY-MM-DD')}`;

/**
 * this classe manages TierClassification cache
 */
export class TierClassificationCacheManager implements ITierClassificationCacheManager {
  private isCacheLoaded = false;
  private isCacheLoading = false;
  private isExpirationListened = false;

  /**
   * load the cached content
   * @param context
   * @param key
   */
  public async loadCacheData(context?: Context, key?: number) {
    if (!this.isCacheLoaded && !this.isCacheLoading) {
      this.isCacheLoading = true;
      context?.log.info('cache is loading');
      await this.cacheClassificationRulesRules();
      await this.cacheExceptionRules();
      await this.cacheOperatingOurs(context, key);
      this.isCacheLoaded = true;
      this.isCacheLoading = false;
      context?.log.info('cache is loaded');
    }
    if (!this.isExpirationListened) {
      cache.on('expired', (key: string, value: unknown) => {
        if (
          key.includes(EXCEPTION_RULES_CACHE_KEY) ||
          key.includes(CLASSIFICATION_RULES_CACHE_KEY) ||
          key.includes(OPERATING_HOURS_PREFIX)
        ) {
          context?.log.info('cache has expired');
          this.isCacheLoaded = false;
          this.loadCacheData(); // not the more efficient when : one kind of data expired, everything is reloaded
        }
      });
      this.isExpirationListened = true;
    }
  }
  /**
   * load in cache the exceptionRules
   */
  private async cacheExceptionRules(): Promise<void> {
    const limit = 50;
    let offset = 0;
    const exceptionRules: IClassificationRule[] = [];
    let fetchedRules: IClassificationRule[] = [];
    do {
      fetchedRules = await fetchAllTestExceptionRules(limit, offset);
      exceptionRules.push(...fetchedRules);
      offset += limit;
    } while (fetchedRules.length === limit);
    cache.set(EXCEPTION_RULES_CACHE_KEY, exceptionRules);
  }

  /**
   * load in cache the classificationRules
   */
  private async cacheClassificationRulesRules(): Promise<void> {
    const limit = 50;
    let offset = 0;
    const classificationRules: IClassificationRule[] = [];
    let fetchedRules: IClassificationRule[] = [];
    do {
      fetchedRules = await fetchAllTestClassificationRules(limit, offset);
      classificationRules.push(...fetchedRules);
      offset += limit;
    } while (fetchedRules.length === limit);
    cache.set(CLASSIFICATION_RULES_CACHE_KEY, classificationRules);
  }
  /**
   * load in cache the operating hours
   * @param context
   * @param key
   */
  private async cacheOperatingOurs(context?: Context, key?: number): Promise<void> {
    const operatingHours = await getSpectraOperatingHours(context, key?.toString());
    cache.set(operatingHoursCacheKey(), operatingHours);
  }

  /**
   * retrieve the operating hours from the cache
   */
  public getCachedOperatingHours(): SpectraOpeningHours | null {
    const cachedValue = cache.get<SpectraOpeningHours>(operatingHoursCacheKey());
    return cachedValue ?? null;
  }

  /**
   *  retrieve the exception roles from the cache
   * @param parameters the parameters used to filter rules for a given test context
   */
  public getCachedExceptionRules(parameters: RuleCacheParameters): IClassificationRule[] | null {
    const cachedValues = cache.get<IClassificationRule[]>(EXCEPTION_RULES_CACHE_KEY);
    return cachedValues ? this.filterRules(cachedValues, parameters) : null;
  }

  /**
   *  retrieve the classification roles from the cache
   * @param parameters the parameters used to filter rules for a given test context
   */
  public getCachedClassificationRules(parameters: RuleCacheParameters): IClassificationRule[] | null {
    const cachedValues = cache.get<IClassificationRule[]>(CLASSIFICATION_RULES_CACHE_KEY);
    return cachedValues ? this.filterRules(cachedValues, parameters) : null;
  }

  /**
   * search for the rules matching the parameters
   * @param rules
   * @param parameters
   */
  private filterRules(rules: IClassificationRule[], parameters: RuleCacheParameters): IClassificationRule[] {
    const { facilityType, codeType, resultTestCode, patientType } = parameters;
    // the filter apply filtering done in the /applicable-rules enpoint but locally with the cached data
    return rules.filter((rule) => {
      return (
        rule.codeType === codeType &&
        (rule.facilityType === facilityType || rule.facilityType === FacilityTypeEnum.STUDY) &&
        rule.patientType === patientType &&
        rule.resultTestCode === resultTestCode
      );
    });
  }
}
export const tierClassificationCacheManager = new TierClassificationCacheManager();
