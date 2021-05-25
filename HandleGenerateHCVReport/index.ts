import { AzureFunction, Context } from '@azure/functions';
import { groupBy } from 'lodash';
import * as apiClient from '../services/api-client';
import { IAlertDTO, ICreateSummaryPdf } from '../types';

const generateHCVReport: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log('Executing function GenerateHCVReport at:', timeStamp);

  const alerts: IAlertDTO[] = await apiClient.getUnReportedHCVAlerts();

  if (!alerts || !alerts.length) {
    context.log.info('No HCV alerts found to report');
    return;
  }

  const hcvAlertsByFacility = groupBy(alerts, 'hlabNumber');

  context.log.info(`Fetched ${alerts.length} items in ${Object.keys(hcvAlertsByFacility).length} HCV alerts.`);

  for (const hlabNum in hcvAlertsByFacility) {
    const pdf: ICreateSummaryPdf = {
      hlabNum,
      alerts: [],
    };

    for (const message of hcvAlertsByFacility[hlabNum]) {
      if (!pdf.alerts.includes(message.id)) {
        pdf.alerts.push(message.id);
      }
    }

    if (pdf.alerts.length > 0) {
      context.log.info('Create HCV summary PDF:', hlabNum, pdf);
      await apiClient.generateHCVPdf(pdf);
    } else {
      context.log.info('No PDF to create');
    }
  }
};

export default generateHCVReport;
