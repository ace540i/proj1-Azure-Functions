import { Engine } from 'json-rules-engine';

export type IRuleEngineOperator = (factValue: string, jsonValue: string) => boolean;

const customOperators: Record<string, IRuleEngineOperator> = {
  startsWith: (factValue, jsonValue) => {
    if (!factValue.length) return false;
    return factValue.toLowerCase().indexOf(jsonValue.toLowerCase()) === 0;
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
