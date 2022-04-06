import { Almanac, DynamicFactCallback, Engine, RuleProperties } from 'json-rules-engine';
import { find, get } from 'lodash';
import moment from 'moment-timezone';
import { belongsToCorporations } from '../services/api-client';
import { ResultDataDTO } from '../types';
import { isLoadTestCodeExcluded } from './exclusions';
import { inclusionCorporationsAcronymsList } from './facilities';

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

    const age = patientDob && collectionDateTime ? moment(collectionDateTime).diff(moment(patientDob), 'years') : -1;
    return age;
  },

  isCovidStaffNegReportable: async (params: ResultDataDTO, almanac: Almanac) => {
    const INCLUSION_CORP_ACRONYMS_LIST = inclusionCorporationsAcronymsList();

    const patientType: string = await almanac.factValue('patientType');
    const resultTestCode: string = await almanac.factValue('resultTestCode');
    const textualResultFull: string = await almanac.factValue('textualResultFull');
    const hlabNumber: string = await almanac.factValue('hlabNumber');
    const inCorporations: boolean =
      INCLUSION_CORP_ACRONYMS_LIST.length > 0
        ? await belongsToCorporations(hlabNumber, INCLUSION_CORP_ACRONYMS_LIST)
        : false;

    return (
      inCorporations &&
      textualResultFull === 'Negative' &&
      patientType === 'SF' &&
      (resultTestCode === 'RZ83' || resultTestCode === '331')
    );
  },

  isLoadTestCodeExcluded: async (params: ResultDataDTO, almanac: Almanac) => {
    const resultTestCode: string = await almanac.factValue('resultTestCode');
    const orderTestCode: string = await almanac.factValue('orderTestCode');

    return isLoadTestCodeExcluded([{ resultTestCode, orderTestCode }]);
  },
};

const pathResolver = (object: Record<string, any>, path: string): unknown => get(object, path);

export const getRulesEngine = (rules?: RuleProperties[]): Engine => {
  const engine = new Engine(rules ?? [], {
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
