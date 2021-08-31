import { groupBy } from 'lodash';
import { GroupedResultData, ResultDataDTO } from '../../types';

export const groupResults = (results: ResultDataDTO[]): GroupedResultData => {
  const groups = groupBy(results, (item) => `${item.requisitionId}_${item.accessionNumber}_${item.orderTestCode}`);

  const groupedResults = [];

  for (const groupKey in groups) {
    groupedResults.push(groups[groupKey]);
  }

  return groupedResults;
};
