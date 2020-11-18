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

//get tier classification by abnormal flag
export const getClassificationByAbnormalFlag = async (subResult: ResultDataDTO): Promise<number> => {
  const eventType = AbnormalTiersEnum[subResult.abnormalFlag];
  return eventType ? Number(eventType) : 0;
};

//compute highest tier between current cumputed highest tier and other (custom, abnormal, etc) tier
export const getHighestTier = async (
  otherAlertType: number,
  alertType: number,
  highestComputedTier: number,
  otherTiers: any[],
  reasoningSteps: any[],
): Promise<ITierAlertType> => {
  const highestOtherTier = otherTiers.length ? Math.min(...otherTiers) : 0;
  const tierAlertType: ITierAlertType = { tier: highestComputedTier, alertType: alertType };
  if (highestOtherTier > 0 && highestOtherTier < 5) {
    reasoningSteps.push(
      `Highest ${
        otherAlertType === AlertTypesEnum.CUSTOM
          ? 'Custom'
          : otherAlertType === AlertTypesEnum.ABNORMAL
          ? 'Abnormal'
          : 'Unknown'
      } Tier is ${highestOtherTier}.`,
    );

    if (highestOtherTier < highestComputedTier) {
      tierAlertType.tier = highestOtherTier;
    }
    //always set the last AlertType regardless of how the Tier is classified
    //SK-find the requirement and clarify
    tierAlertType.alertType = otherAlertType;
  }

  return tierAlertType;
};
