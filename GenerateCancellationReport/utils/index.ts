import { Context } from '@azure/functions';
import { groupBy } from 'lodash';
import moment from 'moment-timezone';
import * as apiClient from '../../services/api-client';
import { HLabCancelData, IFacilityDetails } from '../../types';
import { CancellationReportGroup, CancellationReportGroupItem, PdfCancellationReportData } from '../types';

export const getStartDate = (): string => {
  return moment.utc().subtract('1', 'day').format('M/D/YYYY hh:mm:ssA');
};

export const processFacilityGroup = async (context: Context, cancelDataItems: HLabCancelData[]): Promise<void> => {
  const hlabNumber = cancelDataItems[0].hlabNumber;
  const facility: IFacilityDetails = await apiClient.fetchActiveFacilityByHlabNum(cancelDataItems[0].hlabNumber);

  if (!facility) {
    context.log.warn(`No active facility found for hlabNumber ${hlabNumber}, skipping report.`);
    return;
  }

  const reportPayload: PdfCancellationReportData = mapToCancellationReportData(cancelDataItems, facility.location);

  await apiClient.generateCancellationReport(reportPayload);
};

export const mapToCancellationReportData = (
  cancelDataItems: HLabCancelData[],
  location: string,
): PdfCancellationReportData => {
  return {
    hlabNumber: cancelDataItems[0].hlabNumber,
    facilityNumber: cancelDataItems[0].fmcNumber,
    facilityName: cancelDataItems[0].facilityName,
    medicalDirector: location === 'W' ? 'Dr. C. O. Burdick, MD' : 'Suresh Gupta, MD',
    facilityAddress: location === 'W' ? '525 Sycamore Drive, Milpitas, CA 95035' : '8 King Rd, Rockleigh, NJ 07647',
    facilityPhoneNumber: location === 'W' ? '1-800-433-3773' : '1-800-522-4662',
    printTime: moment().tz('America/New_York').format('M/D/YYYY hh:mm:ss A z'),
    items: mapReportItems(cancelDataItems),
  };
};

export const mapReportItems = (cancelDataItems: HLabCancelData[]): CancellationReportGroup[] => {
  const groups: CancellationReportGroup[] = [];

  const itemsByPatientId = groupBy(cancelDataItems, 'patientId');

  for (const patientId in itemsByPatientId) {
    const testResults: CancellationReportGroupItem[] = [];

    for (const cancelDataItem of itemsByPatientId[patientId]) {
      if (isRelevantCanceledReason(cancelDataItem)) {
        testResults.push({
          orderTestName: cancelDataItem.orderTestName,
          collectionDate: moment(cancelDataItem.collectionDateTime).format('M/D/YYYY'),
          receivedDate: moment(cancelDataItem.establishedDateTime).format('M/D/YYYY'),
          cancellationReason: cancelDataItem.condname,
        });
      }
    }

    groups.push({
      requisitionId: cancelDataItems[0].requisitionId,
      doctor: cancelDataItems[0].refpname,
      patientName: cancelDataItems[0].patientName,
      testResults,
    });
  }

  return groups;
};

export const isRelevantCanceledReason = (cancelDataItem: HLabCancelData): boolean => {
  const { condname } = cancelDataItem;
  const reg = /(^canceled by|^test[s]? canceled)/;
  return !reg.test(condname.toLowerCase());
}
