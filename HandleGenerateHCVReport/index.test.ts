import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';
import generateHCVReport from './index';

describe('Function: Handle Generate HCV PDF', () => {
  const context = mock<Context>();
  context.log.warn = jest.fn();
  context.log.info = jest.fn();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with HCV Alerts for creating HCV report', async () => {
    const facAlerts = [
      {
        id: 8643,
        hlabFacilituNumber: 'A100443',
      },
      {
        id: 9465,
        hlabFacilituNumber: 'A100443',
      },
      {
        id: 9466,
        hlabFacilituNumber: 'A100444',
      },
    ];

    const spy = {
      getUnReportedHCVAlerts: jest.spyOn(apiClient, 'getUnReportedHCVAlerts').mockResolvedValue(facAlerts),
      generateHCVPdf: jest.spyOn(apiClient, 'generateHCVPdf'),
      loggerInfo: jest.spyOn(context.log, 'info'),
    };

    await generateHCVReport(context);

    // then
    expect(spy.getUnReportedHCVAlerts).toHaveBeenCalledTimes(1);
    expect(spy.generateHCVPdf).toHaveBeenCalledTimes(1);
  });
});
