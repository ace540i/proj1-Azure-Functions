import { Context } from '@azure/functions';
import * as serviceBus from '../utils/serviceBus';
import * as exclusions from './utils/exclusions';
import * as reportable from './utils/reportable';
import { ResultDataDTO } from '../types';
import handleCorrectedResult from './index';

describe('HandleCorrectedResult', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  process.env.NON_ELIGIBLE_TEST_TOPIC = 'sbt-noneligible-test';
  process.env.TIER_CLASSIFICATION_TOPIC = 'sbt-eligible-test';

  const sendToServiceBusTopic = jest.spyOn(serviceBus, 'sendToServiceBusTopic').mockResolvedValue(null);
  const isTestCodeExcluded = jest.spyOn(exclusions, 'isTestCodeExcluded').mockReturnValue(false);
  const parseReportableCorrections = jest.spyOn(reportable, 'parseReportableCorrections').mockReturnValue({
    reportableCorrections: [],
    otherCorrections: [],
  });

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

    it('should should send reportable corrections to classification topic', async () => {
      // given

      isTestCodeExcluded.mockReset().mockReturnValue(false);
      sendToServiceBusTopic.mockReset().mockResolvedValue(null);
      parseReportableCorrections.mockReset().mockReturnValue({
        reportableCorrections: [
          {
            requisitionId: 'REQ-111',
          },
          {
            requisitionId: 'REQ-222',
          },
          {
            requisitionId: 'REQ-333',
          },
        ] as ResultDataDTO[],
        otherCorrections: [
          {
            requisitionId: 'REQ-444',
          },
          {
            requisitionId: 'REQ-555',
          },
        ] as ResultDataDTO[],
      });

      const group = [{ requisitionId: '123' }] as ResultDataDTO[];

      // when
      await handleCorrectedResult(context, group);

      // then

      expect(sendToServiceBusTopic).toHaveBeenCalledTimes(1);
      expect(sendToServiceBusTopic).toHaveBeenCalledWith('sbt-eligible-test', [
        {
          requisitionId: 'REQ-111',
        },
        {
          requisitionId: 'REQ-222',
        },
        {
          requisitionId: 'REQ-333',
        },
      ]);
    });
  });
});
