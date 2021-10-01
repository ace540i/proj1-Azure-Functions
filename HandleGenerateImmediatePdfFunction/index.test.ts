import { Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { getMessages } from '../test-data/utils/service-bus';
import { RightFax } from '../types/RightFax';
import * as serviceBus from '../utils/service-bus/serviceBus';
/*
 * need to be instancied before  importing tested functions
 * due to the creation of functions module scoped servicebus buffer instance
 */
/* eslint-disable */
const serviceBusBufferInstance = {
  sendToServiceBusTopic: jest.fn(),
  execute: jest.fn(),
};
import handleGenerateImmediatePdf from './index';
/* eslint-enable */
jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});

process.env.RIGHT_FAX_JOB_REPORT_TOPIC = 'sbt-rightfax-job';

describe('Function: Handle Generate Immediate PDF', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  const spy = {
    getLatestQueueMessages: jest.spyOn(serviceBus, 'getLatestQueueMessages').mockResolvedValue(
      getMessages([
        { hlabNum: 'A100200', id: 123 },

        {
          hlabNum: 'A100200',
          id: 456,
        },
        {
          hlabNum: 'A100200',
          id: 678,
        },
        {
          hlabNum: 'A123111',
          id: 111,
        },
        {
          hlabNum: 'A123111',
          id: 112,
        },
      ]),
    ),
    completeMessages: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    generateImmediatePdf: jest.spyOn(apiClient, 'generateImmediatePdf').mockResolvedValue([{}] as RightFax[]),
  };

  beforeEach(() => {
    serviceBusBufferInstance.sendToServiceBusTopic.mockReset();
    serviceBusBufferInstance.execute.mockReset();
  });

  it('should call api method with alert IDs, template and container name', async () => {
    // when
    await handleGenerateImmediatePdf(context);

    // then
    expect(spy.getLatestQueueMessages).toHaveBeenCalledTimes(1);
    expect(spy.generateImmediatePdf).toHaveBeenCalledTimes(2);

    expect(spy.generateImmediatePdf).toHaveBeenCalledWith(
      expect.objectContaining({
        hlabNum: 'A100200',
        alerts: [123, 456, 678],
      }),
    );

    expect(spy.generateImmediatePdf).toHaveBeenCalledWith(
      expect.objectContaining({
        hlabNum: 'A123111',
        alerts: [111, 112],
      }),
    );
    expect(spy.completeMessages).toHaveBeenCalled();
  });

  it('should send rightfax data to service bus', async () => {
    // when
    await handleGenerateImmediatePdf(context);

    // then
    expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledTimes(2);
    expect(serviceBusBufferInstance.sendToServiceBusTopic).toHaveBeenCalledWith(
      'sbt-rightfax-job',
      expect.arrayContaining([expect.anything()]),
    );
  });
});
