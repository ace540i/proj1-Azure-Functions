import { TopLevelCondition } from 'json-rules-engine';

export interface ILoadingRule {
  name?: string;
  priority?: number;
  conditions: TopLevelCondition;
  event: {
    type: 'cancel' | 'ignore' | 'load' | 'load-specimen-condition';
  };
}

export type TLoadingRulesResult = 'cancel' | 'load' | 'load-specimen-condition' | 'ignore';
