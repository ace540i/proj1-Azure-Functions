import { Context } from '@azure/functions';
import handleGenerateImmediatePdf from './index';
import * as apiClient from '../services/api-client';
import { ICreateImmediatePdf } from '../types';
import * as serviceBus from '../utils/serviceBus';

describe('Function: Handle Generate Immediate PDF', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  const spyApi = {
    generateImmediatePdf: jest.spyOn(apiClient, 'generateImmediatePdf').mockResolvedValue(null),
    logException: jest.spyOn(apiClient, 'logException').mockResolvedValue(null),
  };

  jest.spyOn(serviceBus, 'sendToServiceBusQueue').mockResolvedValue(null);
  jest.spyOn(serviceBus, 'sendToServiceBusQueue').mockResolvedValue(null);

  it('should call api method with alert ID, template and container name', async () => {
    const pdf: ICreateImmediatePdf = {
      alertId: 123,
    };

    await handleGenerateImmediatePdf(context, { id: 123 });

    expect(spyApi.generateImmediatePdf).toHaveBeenCalledWith(pdf);
  });
});
