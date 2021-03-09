import { trim } from 'lodash';
import { ResultDataDTO } from '../../../types';
import { IEngineRule, TClassificationEventType } from '../../types';
import { getRulesEngine } from '../../../utils/rules-engine';
import { TestResultTiers } from './types';

export const handleResultsWithOperator = (subResult: ResultDataDTO): ResultDataDTO => {
  let textualNumericResult: string = subResult.textualNumericResult;

  if (subResult.textualNumericResult.indexOf('>') > -1) {
    textualNumericResult = String(Number(trim(textualNumericResult, '>< ')) + 0.001);
  }

  if (subResult.textualNumericResult.indexOf('<') > -1) {
    textualNumericResult = String(Number(trim(textualNumericResult, '>< ')) - 0.001);
  }

  return {
    ...subResult,
    textualNumericResult,
  };
};

export const getSubtestClassification = async (
  subResult: ResultDataDTO,
  rules: IEngineRule[],
  resultGroup?: ResultDataDTO[],
): Promise<number> => {
  const eventType = await parseClassificationRules(rules, handleResultsWithOperator(subResult), resultGroup);
  return eventType ? getTierFromEventType(eventType) : 0;
};

export const getExceptionTier = async (
  subResult: ResultDataDTO,
  rules: IEngineRule[],
  tiers: TestResultTiers,
): Promise<number> => {
  const eventType = await parseExceptionRules(rules, subResult, tiers);
  return eventType ? getTierFromEventType(eventType) : 0;
};

export const parseClassificationRules = async (
  rules: IEngineRule[],
  item: ResultDataDTO,
  resultGroup?: ResultDataDTO[],
): Promise<TClassificationEventType | null> => {
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      const engine = getRulesEngine();

      engine.addRule(rule);

      //passing ...item will make all the properties of item to individually set as facts
      //resultGroup is set as another fact
      const { events } = await engine.run({
        ...item,
        resultGroup,
      });

      if (events && events.length > 0) {
        return events[0].type as TClassificationEventType;
      }
    }
  }

  return null;
};

export const parseExceptionRules = async (
  rules: IEngineRule[],
  item: ResultDataDTO,
  tiers: TestResultTiers,
): Promise<TClassificationEventType | null> => {
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      const engine = getRulesEngine();

      engine.addRule(rule);

      const { events } = await engine.run({
        ...item,
        ...tiers,
      });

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
