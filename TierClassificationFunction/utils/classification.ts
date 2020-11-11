import { ResultDataDTO } from '../../types';
import { IEngineRule, TClassificationEventType } from '../types';
import { getRulesEngine } from '../../utils/rules-engine';

export const handleResultsWithOperator = (subResult: ResultDataDTO): ResultDataDTO => {
  if (subResult.textualNumericResult.indexOf('>') > -1) {
    subResult.textualNumericResult = (
      Number(subResult.textualNumericResult.replace('>', '').replace(/\s/g, '')) + 0.001
    ).toString();
  }

  if (subResult.textualNumericResult.indexOf('<') > -1) {
    subResult.textualNumericResult = (
      Number(subResult.textualNumericResult.replace('<', '').replace(/\s/g, '')) - 0.001
    ).toString();
  }
  return subResult;
};

export const getSubtestClassification = async (subResult: ResultDataDTO, rules: IEngineRule[]): Promise<number> => {
  const eventType = await parseClassificationRules(rules, handleResultsWithOperator(subResult));
  return eventType ? getTierFromEventType(eventType) : 0;
};

export const parseClassificationRules = async (
  rules: IEngineRule[],
  item: ResultDataDTO,
): Promise<TClassificationEventType | null> => {
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      const engine = getRulesEngine();

      engine.addRule(rule);

      const { events } = await engine.run(item);

      if (events && events.length > 0) {
        return events[0].type as TClassificationEventType;
      }
    }
  }

  return null;
};

export const getTierFromEventType = (event: TClassificationEventType): number => {
  const events = {
    classify_tier1: 1,
    classify_tier2: 2,
    classify_tier3: 3,
    classify_tier4: 4,
  };

  return events[event] || 0;
};

export const getCustomTier = (resultItem: ResultDataDTO): number => {
  const resultComments = resultItem.resultComments ? resultItem.resultComments.toLowerCase() : null;

  if (resultComments && resultComments.indexOf('custom alert') > -1) {
    return 2;
  }

  if (resultComments && resultComments.indexOf('custom exception') > -1) {
    return 3;
  }

  return 0;
};
