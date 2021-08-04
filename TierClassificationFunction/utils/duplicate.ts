import { maxBy, sortBy, sortedUniqBy } from 'lodash';
import { IACTestResult, IAlertDataWithResults, IdentifiableAlertDataWithResults } from '../../types';

/**
 * remove alert duplicates and return  unique createable alerts
 * when identifier duplicate is found keep the entry having a test result with the most recent lastUpdatedTime date
 * @param alerts the potential duplicated alert (with their unique identifier based for delation)
 */
export const removeDuplicates = (alerts: IdentifiableAlertDataWithResults[]): IAlertDataWithResults[] => {
  const testResutOrderIteratee = (testResult: IACTestResult) => testResult.lastUpdateTime;
  const alertOrderIteratee = (alert: IdentifiableAlertDataWithResults) =>
    -maxBy(alert.testResults, testResutOrderIteratee).lastUpdateTime;
  // sorting alert by the most recent test result to keep the most recent one when removing duplicate
  const sortedAlerts = sortBy(alerts, alertOrderIteratee);
  /*
   *  remove the dup with the same identifier , then remove identifier
   *  from the object not existing in the api Alert resource
   */
  return sortedUniqBy(sortedAlerts, 'identifier').map((identifiableAlert) => {
    const { identifier, ...rest } = identifiableAlert;
    return rest;
  });
};
