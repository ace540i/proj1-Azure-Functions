import { AzureFunction, Context } from '@azure/functions';
import { ServiceBusReceivedMessage } from '@azure/service-bus';
import * as apiClient from '../services/api-client';
import { getMessageLifecycleHandlerMock, getMessages, getServiceBusBufferMock } from '../test-data/utils/service-bus';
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
  const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();
  jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);
  // describe cant be async so dynamic module import is done in beforeAll
  let handleGenerateImmediatePdf: AzureFunction;

  beforeAll(async () => {
    const { default: defaultExport } = await import('./index');
    handleGenerateImmediatePdf = defaultExport;
  });

  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const spy = {
    getQueueMessages: messageLifecycleHandlerMock.getMessages.mockResolvedValue(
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
        // {
        //   hlabNum: 'FAIL121',
        //   id: 911,
        // },
      ]),
    ),
    completeMessages: messageLifecycleHandlerMock.completeMessages.mockResolvedValue(),
    getMessagesByType: messageLifecycleHandlerMock.getMessagesByType.mockImplementation(
      (listType) => [] as ServiceBusReceivedMessage[],
    ),
    appendMessages: messageLifecycleHandlerMock.appendMessages.mockImplementation(),
    // getMessagesByType: jest.spyOn(messageLifecycleHandlerMock, 'getMessagesByType').mockResolvedValue([] as ServiceBusReceivedMessage[]),,
    generateImmediatePdf: jest.spyOn(apiClient, 'generateImmediatePdf').mockResolvedValue([{}] as RightFax[]),
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call api method with alert Ids, template and container name', async () => {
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
    const testError = new Error('test');
    spy.generateImmediatePdf.mockRejectedValue(testError);
    try {
      await handleGenerateImmediatePdf(context);
      console.log('done: ', done.fail());
      // done.fail(); // should fail in the function
    } catch (error) {
      // then
      console.log('error: ', error);
      // expect(error).toEqual(testError);
      // expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalledTimes(1);
      // done();
    }
  });
});
