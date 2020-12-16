import moment from 'moment';
import { IACTestResult, IAlertDataWithResults, ResultDataDTO } from '../../types';
import { mapToObject, mappingACAlert, mappingACTestResults } from '../../utils/mapper';
import { getUTCDateByLocationTimezone } from '../../utils/location-timezones';

const mapToACAlert = (itemDTO: ResultDataDTO): IAlertDataWithResults =>
  mapToObject<IAlertDataWithResults>(mappingACAlert, itemDTO);

const mapToACTestResult = (itemsDTO: ResultDataDTO[]): IACTestResult[] => {
  const testResults: IACTestResult[] = [];

  for (const item of itemsDTO) {
    testResults.push({
      ...mapToObject<Omit<IACTestResult, 'specimenReceivedDateTime' | 'collectionDateTime' | 'releaseDateTime'>>(
        mappingACTestResults,
        item,
      ),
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
      releaseDateTime: getTestResultReleaseDateTime(item.releaseDateTime, item.eastWestFlag),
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

const getTestResultReleaseDateTime = (releaseDateTime: number, location: 'SE' | 'SW' | 'SS'): string => {
  const datetime = String(releaseDateTime);

  if (!(datetime && datetime.length >= 12)) {
    return '';
  }

  const date = datetime.substr(0, 8);
  const time = datetime.substr(8, 4);

  return getUTCDateByLocationTimezone(moment(`${date}T${time}`).format(), location)?.format('YYYY-MM-DD HH:mm:ss Z');
};
