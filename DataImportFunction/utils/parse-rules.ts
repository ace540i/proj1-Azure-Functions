import { Engine } from 'json-rules-engine';
import { ResultDataDTO } from '../../types';
import { ILoadingRule, TLoadingRulesResult } from '../types';

export const parseRules = async (rules: ILoadingRule[], item: Partial<ResultDataDTO>): Promise<TLoadingRulesResult> => {
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      const engine = new Engine();

      engine.addOperator('startsWith', (factValue: string, jsonValue: string) => {
        if (!factValue.length) return false;
        return factValue.toLowerCase().indexOf(jsonValue.toLowerCase()) === 0;
      });

      engine.addRule(rule);

      const { events } = await engine.run(item);

      if (events && events.length > 0) {
        return events[0].type as TLoadingRulesResult;
      }
    }
  }

  return 'load';
};
