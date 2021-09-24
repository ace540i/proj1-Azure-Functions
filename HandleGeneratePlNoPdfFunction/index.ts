import { AzureFunction, Context } from '@azure/functions';
import { ProblemReportEnum, ProblemStatusEnum, ProblemStatusReasonEnum } from '../types';
import PlPdfService from '../services/PlPdfService';
import { getQueueMessages } from '../utils/service-bus/serviceBus';
import * as apiClient from '../services/api-client';
import { groupProblemIds } from './utils/group-problems';

const generatePlNoPdf: AzureFunction = async function (context: Context): Promise<void> {
  context.log.info('ServiceBus queue trigger function for generate PL NO Problem PDF');
  const queue = process.env.PL_REPORT_NO_QUEUE;
  const queueMessages = (await getQueueMessages<{ id: number }>(queue)).map((message) => message.body);

  const { pdfIds, updateIds } = await groupProblemIds(context, queueMessages);

  if (updateIds.length > 0) {
    context.log.info('Move problems to update status (will not be included in report)', updateIds);
    await apiClient.patchProblemStatus({
      problemIds: updateIds,
      problemStatus: ProblemStatusEnum.UPDATE,
      problemStatusReason: ProblemStatusReasonEnum.ADD_NOTE,
      userNotes: 'NO Entered in Hlab',
      department: 2, // Lab department
    });
  }

  await PlPdfService.generatePdf(context, pdfIds, queue, ProblemReportEnum.NO);
};

export default generatePlNoPdf;
