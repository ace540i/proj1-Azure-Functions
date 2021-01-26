import { trim } from 'lodash';
import { ResultDataDTO, AlertTypesEnum, AbnormalTiersEnum } from '../../types';
import { IEngineRule, TClassificationEventType, ITierAlertType } from '../types';
import { getRulesEngine } from '../../utils/rules-engine';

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

export const parseClassificationRules = async (
  rules: IEngineRule[],
  item: ResultDataDTO,
  resultGroup?: ResultDataDTO[],
): Promise<TClassificationEventType | null> => {
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      const engine = getRulesEngine();

      engine.addRule(rule);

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

// Get tier classification by abnormal flag
export const getClassificationByAbnormalFlag = (subResult: ResultDataDTO): number => {
  const eventType = AbnormalTiersEnum[subResult.abnormalFlag];
  return eventType ? Number(eventType) : 0;
};
