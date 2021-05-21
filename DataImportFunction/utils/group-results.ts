import { groupBy } from 'lodash';
import { GroupedResultData, ResultDataDTO } from '../../types';

export const groupResults = (results: ResultDataDTO[]): GroupedResultData => {
  const groups = groupBy(
    results,
    (item) =>
      `${item.requisitionId}_${item.patientId}_${item.accessionNumber}_${item.orderTestCode}_${item.testCategory}`,
  );

  const groupedResults = [];

  for (const groupKey in groups) {
    groupedResults.push(groups[groupKey]);
  }

  return groupedResults;
};
