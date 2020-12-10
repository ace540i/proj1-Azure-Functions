import { Context } from '@azure/functions';
import handleGenerateSummaryPdf from './index';
import * as apiClient from '../services/api-client';
import { ICreateSummaryPdf } from '../types';

describe('Function: Handle Generate Summary PDF', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  const spyApi = {
    generateSummaryPdf: jest.spyOn(apiClient, 'generateSummaryPdf'),
  };

  it('should call api method with alert ID, template and container name', () => {
    const pdf: ICreateSummaryPdf = {
      alerts: [123, 456],
    };

    handleGenerateSummaryPdf(context, [123, 456]);

    expect(spyApi.generateSummaryPdf).toHaveBeenCalledWith(pdf);
  });
});
