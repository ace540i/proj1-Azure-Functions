import { DynamicFactCallback, Engine } from 'json-rules-engine';
import { find, get } from 'lodash';
import moment from 'moment-timezone';
import { ResultDataDTO } from '../types';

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

  includesOneExactOf: (factValue, jsonValue: string[]) => {
    if (!factValue || !factValue.length || !Array.isArray(jsonValue)) return false;
    return jsonValue.some((keyword) => factValue.toLowerCase() === keyword.toLowerCase());
  },

  doesNotIncludeOneOf: (factValue, jsonValue: string[]) => {
    if (!factValue || !factValue.length || !Array.isArray(jsonValue)) return true;
    return !jsonValue.some((keyword) => factValue.toLowerCase().indexOf(keyword.toLowerCase()) > -1);
  },

  // You can add more operators here...
};

const customFacts: Record<string, DynamicFactCallback> = {
  resultGroupItem: async (params: ResultDataDTO, almanac) => {
    const resultGroup = await almanac.factValue<ResultDataDTO[]>('resultGroup');

    return params.resultTestCode && resultGroup ? find(resultGroup, { resultTestCode: params.resultTestCode }) : {};
  },

  patientAge: async (params, almanac) => {
    const patientDob: string = await almanac.factValue('patientDob');
    const collectionDateTime: number = await almanac.factValue('collectionDateTime');

    const age =
      patientDob && collectionDateTime
        ? moment(collectionDateTime, 'YYYYMMDDhhmm').diff(moment(patientDob, 'YYYYMMDDhhmm'), 'years')
        : -1;
    return age;
  },
};

const pathResolver = (object: Record<string, any>, path: string): unknown => get(object, path);

export const getRulesEngine = (): Engine => {
  const engine = new Engine([], {
    pathResolver,
  });

  for (const operatorName in customOperators) {
    engine.addOperator(operatorName, customOperators[operatorName]);
  }

  for (const factName in customFacts) {
    engine.addFact(factName, customFacts[factName]);
  }

  return engine;
};
