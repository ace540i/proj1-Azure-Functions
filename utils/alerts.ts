import { AzureFunction, Context } from '@azure/functions';
import { groupBy, uniq } from 'lodash';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';
export interface IUniqueAkertKeyParameters {
  testCategory: string;
  requisitionId: string;
  accessionNumber: string;
  orderTestCode: string;
  alertCallDataPk: number;
}

export const getAlertUniqueKey = (parameters: IUniqueAkertKeyParameters): string => {
  if (parameters.testCategory?.toLowerCase() === 'micro') {
    return `${parameters.requisitionId}_${parameters.accessionNumber}_${parameters.orderTestCode}`;
  }

  return parameters.alertCallDataPk.toString();
};

export const generateHCVReport: AzureFunction = async function (
  context: Context,
  alerts: { id: number; hlabFacilityNumber: string }[],
): Promise<{
  successIds: number[];
  errorIds: number[];
}> {
  const timeStamp = new Date().toISOString();
  const errorIds: number[] = [];
  const successIds: number[] = [];

  context.log.verbose('Executing function GenerateHCVReport at:', timeStamp);

  if (!alerts || !alerts.length) {
    context.log.info('No HCV alerts found to report');
    return;
  }

  const hcvAlertsByFacility = groupBy(alerts, 'hlabFacilityNumber');

  context.log.info(`Fetched ${alerts.length} items in ${Object.keys(hcvAlertsByFacility).length} HCV alerts.`);

  for (const entry of Object.entries(hcvAlertsByFacility)) {
    const [hlabNum, values] = entry;
    const alertsIds = uniq(values.map(({ id }) => id));

    try {
      const pdf: ICreateSummaryPdf = {
        hlabNum,
        alerts: alertsIds,
      };

      if (!pdf.alerts.length) {
        context.log.verbose('No HCV Summary PDF to create');
        continue;
      }

      context.log.verbose('Create HCV Summary PDF:', hlabNum, pdf);

      await apiClient.generateHCVPdf(pdf);

      successIds.push(...pdf.alerts);
    } catch (error) {
      errorIds.push(...alertsIds);

      context.log.error('[ERROR] Unable to generate PDF for hlabNumber: ', hlabNum, ' - ', error.message);
    }
  }

  return { errorIds, successIds };
};
