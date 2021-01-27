import { TopLevelCondition } from 'json-rules-engine';
import { IClassificationRule, IEngineRule, TClassificationEventType } from '../../types';

export const formatClassificationRuleForEngine = (rule: IClassificationRule): IEngineRule => {
  const json: { conditions: TopLevelCondition } = rule.ruleJson ? JSON.parse(rule.ruleJson) : null;

  if (!json || !json.conditions) {
    throw new Error(`Invalid JSON for rule: ${rule.id}`);
  }

  if (rule.tier < 1 || rule.tier > 4) {
    throw new Error(`Invalid Tier for rule: ${rule.id}`);
  }

  return {
    name: `rule-id-${rule.id}`,
    conditions: json.conditions,
    event: {
      type: `classify_tier${rule.tier}` as TClassificationEventType,
    },
  };
};
