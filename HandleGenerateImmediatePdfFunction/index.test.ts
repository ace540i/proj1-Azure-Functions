import { AzureFunction, Context } from '@azure/functions';
import * as apiClient from '../services/api-client';
import { getMessageRetryHandlerMock, getMessages, getServiceBusBufferMock } from '../test-data/utils/service-bus';
import { RightFax } from '../types/RightFax';
import * as serviceBus from '../utils/service-bus/serviceBus';
/*
 * need to be instancied before  importing tested functions
 * due to the creation of functions module scoped servicebus buffer instance
 */
/* eslint-disable */
const serviceBusBufferInstance = getServiceBusBufferMock();
/* eslint-enable */
jest.mock('../utils/service-bus/ServiceBusBuffer', () => {
  return jest.fn().mockImplementation(() => serviceBusBufferInstance);
});
process.env.RIGHT_FAX_JOB_REPORT_TOPIC = 'sbt-rightfax-job';

describe('Function: Handle Generate Immediate PDF', () => {
  const messageRetryHandlerMock = getMessageRetryHandlerMock();
  const messageRetrySpy = jest.spyOn(serviceBus, 'getMessageRetryHandler').mockReturnValue(messageRetryHandlerMock);
  // describe cant be async so dynamic module import is done in beforeAll
  let handleGenerateImmediatePdf: AzureFunction;
  beforeAll(async () => {
    const { default: defaultExport } = await import('./index');
    handleGenerateImmediatePdf = defaultExport;
  });

  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  const spy = {
    getQueueMessages: jest.spyOn(serviceBus, 'getQueueMessages').mockResolvedValue(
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
    messageRetrySpy,
    completeMessages: jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue(),
    generateImmediatePdf: jest.spyOn(apiClient, 'generateImmediatePdf').mockResolvedValue([{}] as RightFax[]),
  };

  beforeEach(() => {
    serviceBusBufferInstance.sendToServiceBusTopic.mockReset();
    serviceBusBufferInstance.execute.mockReset();
    spy.generateImmediatePdf.mockClear();
    spy.getQueueMessages.mockClear();
    spy.messageRetrySpy.mockReset().mockImplementation();
  });

  it('should call api method with alert IDs, template and container name', async () => {
    // when
    await handleGenerateImmediatePdf(context);

    // then
    expect(spy.getQueueMessages).toHaveBeenCalledTimes(1);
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

  it('should retry all the messages when an error occur', async (done) => {
    // when
    spy.generateImmediatePdf.mockRejectedValue(new Error('test'));
    try {
      await handleGenerateImmediatePdf(context);
      done.fail(); // should fail in the function
    } catch (error) {
      // then
      expect(messageRetryHandlerMock.tryRetry).toHaveBeenCalledTimes(1);
      done();
    }
  });
});
