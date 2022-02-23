import { ResultDataDTO } from '../../types';
import { ILoadingRule, TLoadingRulesResult } from '../types';
import { getRulesEngine } from '../../utils/rules-engine';

export const parseRules = async (rules: ILoadingRule[], item: Partial<ResultDataDTO>): Promise<TLoadingRulesResult> => {
  const engine = getRulesEngine(rules);

  const { events } = await engine.run(item);

  return events && events.length > 0 ? (events[0]?.type as TLoadingRulesResult) : 'ignore';
};
