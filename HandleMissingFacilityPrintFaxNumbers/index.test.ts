import { AzureFunction, Context } from '@azure/functions';
import * as api from '../services/api-client';
import { getMessageLifecycleHandlerMock, getMessages } from '../test-data/utils/service-bus';
import * as serviceBus from '../utils/service-bus/serviceBus';

describe('Function: Handle Missing Facility Print Fax Numbers', () => {
  const messageLifecycleHandlerMock = getMessageLifecycleHandlerMock();
  jest.spyOn(serviceBus, 'getMessageLifecycleHandler').mockReturnValue(messageLifecycleHandlerMock);
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  let handleMissingFacilityPrintFaxNumbers: AzureFunction;
  beforeAll(async () => {
    process.env.REPORT_SUMMARY_QUEUE = 'report-summary-queue'; // BAD should be handled diferently
    const { default: defaultExport } = await import('./index');
    handleMissingFacilityPrintFaxNumbers = defaultExport;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should not call email api if no queue message are available', async () => {
    // given
    process.env.FACILITY_MISSING_PRINT_FAX_QUEUE = 'test';
    const spyGetQueueMessages = messageLifecycleHandlerMock.getMessages.mockResolvedValue([]);
    const spyCompleteMessages = messageLifecycleHandlerMock.completeMessages.mockResolvedValue();
    const spyEmailMissingFacilityPrintFaxNumbers = jest.spyOn(api, 'emailMissingFacilityPrintFaxNumbers');

    // when
    await handleMissingFacilityPrintFaxNumbers(context);

    // then
    expect(spyGetQueueMessages).toHaveBeenCalledTimes(1);
    expect(spyEmailMissingFacilityPrintFaxNumbers).toHaveBeenCalledTimes(0);
    expect(spyCompleteMessages).not.toHaveBeenCalled();
  });

  it('should call email api with only uniq hlabNumbers from queue message', async () => {
    // given
    process.env.FACILITY_MISSING_PRINT_FAX_QUEUE = 'test';
    const spyGetQueueMessages = messageLifecycleHandlerMock.getMessages.mockResolvedValue(
      getMessages([{ hlabNum: '123' }, { hlabNum: '123' }, { hlabNum: '456' }]),
    );
    const spyEmailMissingFacilityPrintFaxNumbers = jest
      .spyOn(api, 'emailMissingFacilityPrintFaxNumbers')
      .mockResolvedValue({ status: 'success' });
    const spyCompleteMessages = messageLifecycleHandlerMock.completeMessages.mockResolvedValue();

    // when
    await handleMissingFacilityPrintFaxNumbers(context);

    // then
    expect(spyGetQueueMessages).toHaveBeenCalledTimes(1);
    expect(spyEmailMissingFacilityPrintFaxNumbers).toHaveBeenCalledTimes(1);
    expect(spyEmailMissingFacilityPrintFaxNumbers).toHaveBeenCalledWith(['123', '456']);
    expect(spyCompleteMessages).toHaveBeenCalledTimes(1);
  });

  it('should retry queue messages on error', async (done) => {
    // given
    process.env.FACILITY_MISSING_PRINT_FAX_QUEUE = 'test';
    const queueMessages = getMessages([{ hlabNum: '123' }, { hlabNum: '123' }, { hlabNum: '456' }]);
    messageLifecycleHandlerMock.getMessages.mockResolvedValue(queueMessages);
    jest.spyOn(api, 'emailMissingFacilityPrintFaxNumbers').mockRejectedValue(new Error('test'));

    // when
    try {
      await handleMissingFacilityPrintFaxNumbers(context);
      done.fail(); //not supposed to happen
    } catch (error) {
      // then
      expect(messageLifecycleHandlerMock.tryRetry).toHaveBeenCalled();
      done();
    }
  });
});
