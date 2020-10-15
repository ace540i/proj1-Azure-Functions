import { ResultDataDTO } from '../../types';
import { ILoadingRule, TLoadingRulesResult } from '../types';
import { getRulesEngine } from '../../utils/rules-engine';

export const parseRules = async (rules: ILoadingRule[], item: Partial<ResultDataDTO>): Promise<TLoadingRulesResult> => {
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      const engine = getRulesEngine();

      engine.addRule(rule);

      const { events } = await engine.run(item);

      if (events && events.length > 0) {
        return events[0].type as TLoadingRulesResult;
      }
    }
  }

  return 'ignore';
};
