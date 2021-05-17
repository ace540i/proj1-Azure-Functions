import { ResultDataDTO } from '../../types';
import { ILoadingRule } from '../types';
import { parseRules } from './parse-rules';

export interface ORDSParseResultsOutput {
  canceledTests: ResultDataDTO[];
  eligibleTests: ResultDataDTO[];
  nonEligibleTests: ResultDataDTO[];
  specimenConditions: ResultDataDTO[];
  correctedResults: ResultDataDTO[];
}

export const parseResults = async (
  results: ResultDataDTO[],
  rules: ILoadingRule[],
): Promise<ORDSParseResultsOutput> => {
  const canceledTests = [];
  const eligibleTests = [];
  const nonEligibleTests = [];
  const specimenConditions = [];
  const correctedResults = [];

  for (const resultItem of results) {
    const action = await parseRules(rules, { ...resultItem });

    if (action === 'cancel') {
      canceledTests.push(resultItem);
    } else if (action === 'load') {
      // Custom case for 'Corrected' results
      if (
        resultItem.resultStatus === 'C' &&
        resultItem.resultComment &&
        resultItem.resultComment.toLowerCase().includes('the previously reported result of')
      ) {
        correctedResults.push(resultItem);
      } else {
        eligibleTests.push(resultItem);
      }
    } else if (action === 'load-specimen-condition') {
      specimenConditions.push(resultItem);
    } else {
      nonEligibleTests.push(resultItem);
    }
  }

  return {
    canceledTests,
    eligibleTests,
    nonEligibleTests,
    specimenConditions,
    correctedResults,
  };
};
