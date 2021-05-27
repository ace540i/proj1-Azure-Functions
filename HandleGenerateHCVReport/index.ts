import { AzureFunction, Context } from '@azure/functions';
import { groupBy, uniq } from 'lodash';
import * as apiClient from '../services/api-client';
import { IAlertDTO, ICreateSummaryPdf } from '../types';

const generateHCVReport: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function GenerateHCVReport at:', timeStamp);

  const alerts: { id: number; hlabFacilituNumber: string }[] = await apiClient.getUnReportedHCVAlerts();

  if (!alerts || !alerts.length) {
    context.log.info('No HCV alerts found to report');
    return;
  }

  const hcvAlertsByFacility = groupBy(alerts, 'hlabFacilituNumber');

  context.log.info(`Fetched ${alerts.length} items in ${Object.keys(hcvAlertsByFacility).length} HCV alerts.`);

  Object.entries(hcvAlertsByFacility).forEach(async (entry) => {
    const [hlabNum, values] = entry;

    const pdf: ICreateSummaryPdf = {
      hlabNum,
      alerts: uniq(values.map(({ id }) => id)),
    };

    if (!pdf.alerts.length) {
      context.log.info('No HCV Summary PDF to create');
    } else {
      context.log.info('Create HCV Summary PDF:', hlabNum, pdf);
      await apiClient.generateHCVPdf(pdf);
    }
  });
};

export default generateHCVReport;
