import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages } from '../utils/serviceBus';
import * as apiClient from '../services/api-client';
import { groupProblemIds } from './utils/group-problems';

const generatePlDdovPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate summary PL PDF');
  const queue = process.env.PL_REPORT_DDOV_QUEUE;
  const queueMessages = await getQueueMessages<{ id: number }>(queue);

  const { pdfIds, doneIds } = await groupProblemIds(context, queueMessages);

  if (doneIds.length > 0) {
    context.log.info('Move problems to done status (will not be included in report)', doneIds);
    await apiClient.patchProblemStatus({
      problemIds: doneIds,
      problemStatus: ProblemStatusEnum.DONE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'System auto-resolved',
    });
  }

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.DDOV);
};

export default generatePlDdovPdf;
