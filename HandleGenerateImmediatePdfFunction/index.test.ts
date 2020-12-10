import { Context } from '@azure/functions';
import handleGenerateImmediatePdf from './index';
import * as apiClient from '../services/api-client';
import { ICreateImmediatePdf } from '../types';

describe('Function: Handle Generate Immediate PDF', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  const spyApi = {
    generateImmediatePdf: jest.spyOn(apiClient, 'generateImmediatePdf'),
  };

  it('should call api method with alert ID, template and container name', () => {
    const pdf: ICreateImmediatePdf = {
      alertId: 123,
    };

    handleGenerateImmediatePdf(context, { id: 123 });

    expect(spyApi.generateImmediatePdf).toHaveBeenCalledWith(pdf);
  });
});
