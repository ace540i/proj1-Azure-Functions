import { Context } from '@azure/functions';
import * as api from '../services/api-client';
import { getMessages } from '../test-data/utils/service-bus';
import * as serviceBus from '../utils/service-bus/serviceBus';
import handleMissingFacilityPrintFaxNumbers from './index';

describe('Function: Handle Missing Facility Print Fax Numbers', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should not call email api if no queue message are available', async () => {
    // given
    process.env.FACILITY_MISSING_PRINT_FAX_QUEUE = 'test';
    const spygetLatestQueueMessages = jest.spyOn(serviceBus, 'getLatestQueueMessages').mockResolvedValue([]);
    const spyCompleteMessages = jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue();
    const spyEmailMissingFacilityPrintFaxNumbers = jest.spyOn(api, 'emailMissingFacilityPrintFaxNumbers');

    // when
    await handleMissingFacilityPrintFaxNumbers(context);

    // then
    expect(spygetLatestQueueMessages).toHaveBeenCalledTimes(1);
    expect(spyEmailMissingFacilityPrintFaxNumbers).toHaveBeenCalledTimes(0);
    expect(spyCompleteMessages).not.toHaveBeenCalled();
  });

  it('should call email api with only uniq hlabNumbers from queue message', async () => {
    // given
    process.env.FACILITY_MISSING_PRINT_FAX_QUEUE = 'test';
    const spygetLatestQueueMessages = jest
      .spyOn(serviceBus, 'getLatestQueueMessages')
      .mockResolvedValue(getMessages([{ hlabNum: '123' }, { hlabNum: '123' }, { hlabNum: '456' }]));
    const spyEmailMissingFacilityPrintFaxNumbers = jest
      .spyOn(api, 'emailMissingFacilityPrintFaxNumbers')
      .mockResolvedValue({ status: 'success' });
    const spyCompleteMessages = jest.spyOn(serviceBus, 'completeMessages').mockResolvedValue();

    // when
    await handleMissingFacilityPrintFaxNumbers(context);

    // then
    expect(spygetLatestQueueMessages).toHaveBeenCalledTimes(1);
    expect(spyEmailMissingFacilityPrintFaxNumbers).toHaveBeenCalledTimes(1);
    expect(spyEmailMissingFacilityPrintFaxNumbers).toHaveBeenCalledWith(['123', '456']);
    expect(spyCompleteMessages).toHaveBeenCalledTimes(1);
  });
});
