import { Context } from '@azure/functions';
import handleGenerateImmediatePdf from './index';
import * as apiClient from '../services/api-client';
import { ICreateImmediatePdf } from '../types';
import * as serviceBus from '../utils/serviceBus';
import { RightFax } from '../types/RightFax';

process.env.RIGHT_FAX_JOB_REPORT_TOPIC = 'sbt-rightfax-job';

describe('Function: Handle Generate Immediate PDF', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  const spyApi = {
    generateImmediatePdf: jest.spyOn(apiClient, 'generateImmediatePdf').mockResolvedValue([{}] as RightFax[]),
    logException: jest.spyOn(apiClient, 'logException').mockResolvedValue(null),
  };

  const sbTopicSpy = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);
  jest.spyOn(serviceBus, 'sendToServiceBusQueue').mockResolvedValue(null);

  beforeEach(() => {
    sbTopicSpy.mockReset();
  });

  it('should call api method with alert ID, template and container name', async () => {
    const pdf: ICreateImmediatePdf = {
      alertId: 123,
    };

    await handleGenerateImmediatePdf(context, { id: 123 });

    expect(spyApi.generateImmediatePdf).toHaveBeenCalledWith(pdf);
  });

  it('should send rightfax data to service bus', async () => {
    // when
    await handleGenerateImmediatePdf(context, { id: 123, shouldSendFax: true });

    // then

    expect(sbTopicSpy).toHaveBeenCalledTimes(1);
    expect(sbTopicSpy).toHaveBeenCalledWith('sbt-rightfax-job', expect.arrayContaining([expect.anything()]));
  });

  it('should NOT send rightfax data if boolean is false', async () => {
    // when
    await handleGenerateImmediatePdf(context, { id: 123, shouldSendFax: false });

    // then

    expect(sbTopicSpy).not.toHaveBeenCalled();
  });
});
