import { Context } from '@azure/functions';
import * as serviceBus from '../utils/serviceBus';
import * as exclusions from './utils/exclusions';
import { ResultDataDTO } from '../types';
import handleCorrectedResult from './index';

describe('HandleCorrectedResult', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';

  const sendToServiceBusTopic = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);
  const isTestCodeExcluded = jest.spyOn(exclusions, 'isTestCodeExcluded').mockReturnValue(false);

  describe('Main process', () => {
    it('should forward data to non-eligible topic if test code is excluded', async () => {
      // given

      isTestCodeExcluded.mockReset().mockReturnValue(true);
      sendToServiceBusTopic.mockReset().mockResolvedValue(null);

      const group = [{ requisitionId: 'REQ-123' }] as ResultDataDTO[];

      // when
      await handleCorrectedResult(context, group);

      // then
      expect(sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(sendToServiceBusTopic).toHaveBeenCalledWith(
        'sbt-noneligible-test',
        expect.objectContaining({
          reason: 'Corrected result test code is in ignore list.',
          resultData: group,
        }),
      );
    });
  });
});
