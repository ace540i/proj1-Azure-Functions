import { IACTestResult, IAlertDataWithResults, ResultDataDTO } from '../../types';
import { mapToObject, mappingACAlert, mappingACTestResults } from '../../utils/mapper';
import { getUTCDateByLocationTimezone } from '../../utils/location-date-tz';

const mapToACAlert = (itemDTO: ResultDataDTO): IAlertDataWithResults =>
  mapToObject<IAlertDataWithResults>(mappingACAlert, itemDTO);

export const mapToACTestResult = (itemsDTO: ResultDataDTO[]): IACTestResult[] => {
  const testResults: IACTestResult[] = [];

  for (const item of itemsDTO) {
    testResults.push({
      ...mapToObject<Omit<IACTestResult, 'specimenReceivedDateTime' | 'collectionDateTime' | 'releaseDateTime'>>(
        mappingACTestResults,
        item,
      ),
      // Note: lastUpdateTime & creationTime are always in EST time
      lastUpdateTime: getUTCDateByLocationTimezone(item.lastUpdateTime, 'SE').format('YYYY-MM-DD HH:mm:ss Z'),
      timeCreated: getUTCDateByLocationTimezone(item.creationTime, 'SE').format('YYYY-MM-DD HH:mm:ss Z'),
      // TODO update format to YYYY-MM-DD HH:mm:ss Z when table format will be updated
      specimenReceivedDateTime: parseInt(
        getUTCDateByLocationTimezone(item.specimenReceiveDateTime, item.eastWestFlag, 'YYYYMMDDHHmm')?.format(
          'YYYYMMDDHHmm',
        ),
        10,
      ),
      // TODO update format to YYYY-MM-DD HH:mm:ss Z when table format will be updated
      collectionDateTime: parseInt(
        getUTCDateByLocationTimezone(item.collectionDateTime, item.eastWestFlag, 'YYYYMMDDHHmm')?.format(
          'YYYYMMDDHHmm',
        ),
        10,
      ),
      releaseDateTime: getUTCDateByLocationTimezone(item.releaseDateTime, item.eastWestFlag, 'YYYYMMDDHHmm')?.format(
        'YYYY-MM-DD HH:mm:ss Z',
      ),
    });
  }

  return testResults;
};

export const createAlertObjectFromResultItem = (resultItems: ResultDataDTO[]): IAlertDataWithResults => {
  if (!(Array.isArray(resultItems) && resultItems.length > 0)) throw new Error('Result items is empty');

  const data: ResultDataDTO = resultItems[0];

  const alert: IAlertDataWithResults = mapToACAlert(data);
  alert.testResults = mapToACTestResult(resultItems);

  return alert;
};
