import { Context } from '@azure/functions';
import { groupBy } from 'lodash';
import moment from 'moment-timezone';
import * as apiClient from '../../services/api-client';
import { HLabCancelData, IFacilityDetails } from '../../types';
import { getLocationMacroInformation, LocationName } from '../../utils/facilities';
import { CancellationReportGroup, CancellationReportGroupItem, PdfCancellationReportData } from '../types';

export const getStartDate = (): string => {
  return moment.utc().subtract('1', 'day').toISOString();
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
  const locationInformation = getLocationMacroInformation(location as LocationName);
  return {
    hlabNumber: cancelDataItems[0].hlabNumber,
    facilityNumber: cancelDataItems[0].fmcNumber,
    facilityName: cancelDataItems[0].facilityName,
    medicalDirector: locationInformation.director,
    facilityAddress: locationInformation.address,
    facilityPhoneNumber: locationInformation.phoneNumber,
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
      testResults.push({
        orderTestName: cancelDataItem.orderTestName,
        collectionDate: moment(cancelDataItem.collectionDateTime).format('M/D/YYYY'),
        receivedDate: moment(cancelDataItem.establishedDateTime).format('M/D/YYYY'),
        cancellationReason: cancelDataItem.condname,
      });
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
