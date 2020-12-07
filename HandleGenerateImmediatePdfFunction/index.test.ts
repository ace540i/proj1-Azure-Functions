import { Context } from '@azure/functions';
import handleGenerateImmediatePdf from './index';
import * as apiClient from '../services/api-client';
import { ICreatePdf } from '../types';

describe('Function: Handle Generate Immediate PDF', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  const spyApi = {
    generatePdf: jest.spyOn(apiClient, 'generatePdf'),
  };

  it('should call api method with alert ID, template and container name', () => {
    process.env.AZURE_STORAGE_CONTAINER_IMMEDIATE = 'immediate-reports';

    const pdf: ICreatePdf = {
      alertId: 123,
      template: 'immediate',
      container: 'immediate-reports',
    };

    handleGenerateImmediatePdf(context, { id: 123 });

    expect(spyApi.generatePdf).toHaveBeenCalledWith(pdf);
  });
});
