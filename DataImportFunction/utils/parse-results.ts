import { ResultDataDTO } from '../../types';
import { ILoadingRule } from '../types';
import { parseRules } from './parse-rules';

export interface ParseResultsOutput {
  canceledTests: ResultDataDTO[];
  eligibleTests: ResultDataDTO[];
  nonEligibleTests: ResultDataDTO[];
}

export const parseResults = async (results: ResultDataDTO[], rules: ILoadingRule[]): Promise<ParseResultsOutput> => {
  const canceledTests = [];
  const eligibleTests = [];
  const nonEligibleTests = [];

  for (const resultItem of results) {
    const action = await parseRules(rules, { ...resultItem });

    if (action === 'cancel') {
      canceledTests.push(resultItem);
    } else if (action === 'load') {
      eligibleTests.push(resultItem);
    } else {
      nonEligibleTests.push(resultItem);
    }
  }

  return {
    canceledTests,
    eligibleTests,
    nonEligibleTests,
  };
};
