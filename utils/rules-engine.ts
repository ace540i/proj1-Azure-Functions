import { Engine } from 'json-rules-engine';

export type IRuleEngineOperator = (factValue: string, jsonValue: string | string[]) => boolean;

const customOperators: Record<string, IRuleEngineOperator> = {
  startsWith: (factValue, jsonValue: string) => {
    if (!factValue || !factValue.length) return false;
    return factValue.toLowerCase().indexOf(jsonValue.toLowerCase()) === 0;
  },

  includes: (factValue, jsonValue: string) => {
    if (!factValue || !factValue.length) return false;
    return factValue.toLowerCase().indexOf(jsonValue.toLowerCase()) > -1;
  },

  includesOneOf: (factValue, jsonValue: string[]) => {
    if (!factValue || !factValue.length || !Array.isArray(jsonValue)) return false;
    return jsonValue.some((keyword) => factValue.toLowerCase().indexOf(keyword.toLowerCase()) > -1);
  },

  doesNotIncludeOneOf: (factValue, jsonValue: string[]) => {
    if (!factValue || !factValue.length || !Array.isArray(jsonValue)) return true;
    return !jsonValue.some((keyword) => factValue.toLowerCase().indexOf(keyword.toLowerCase()) > -1);
  },

  // You can add more operators here...
};

export const getRulesEngine = (): Engine => {
  const engine = new Engine();

  for (const operatorName in customOperators) {
    engine.addOperator(operatorName, customOperators[operatorName]);
  }

  return engine;
};
