import { Context } from '@azure/functions';
import handleCanceledTest from './index';
import { CanceledTestMessage } from './types';
import * as functions from './utils/functions';
import { ResultDataDTO } from '../types';

const testItem = {
  requisitionId: '00001FS',
  patientId: '8000044444',
  accessionNumber: '700111ZZZ',
  orderTestCode: '762',
  resultTestCode: '762D',
  orderTestName: 'Culture, Stool',
  resultTestName: 'LEVOFLOXACIN',
  textualResultFull: '<=1',
  testCategory: 'HEMO',
} as ResultDataDTO;

const testItems = [testItem];

describe('HandleCanceledTest', () => {
  const context: Context = ({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  } as unknown) as Context;

  const discardResultData = jest.spyOn(functions, 'discardResultData').mockResolvedValue();
  const loadResultData = jest.spyOn(functions, 'loadResultData').mockResolvedValue();

  describe('If result type is covid', () => {
    const message: CanceledTestMessage = {
      type: 'covid',
      resultData: testItems as ResultDataDTO[],
    };

    beforeEach(() => {
      discardResultData.mockReset();
      loadResultData.mockReset();
    });

    describe('Straight cancellation', () => {
      it('should load data if is reportable', async () => {
        // given

        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(true);

        // when
        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Some good reason',
              resultStatus: 'X',
            },
          ],
        });

        // then
        expect(loadResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).toHaveBeenCalledWith(context, [
          {
            ...testItem,
            orderControlReason: 'Some good reason',
            resultStatus: 'X',
          },
        ]);
        expect(discardResultData).not.toHaveBeenCalled();
      });

      it('should discard data if not reportable', async () => {
        // given

        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(false);

        // when
        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Some good reason',
              resultStatus: 'X',
            },
          ],
        });

        // then
        expect(discardResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).not.toHaveBeenCalled();
      });
    });

    describe('Corrected cancellation', () => {
      it('should load data if is reportable and not canceled per facility', async () => {
        // given

        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(true);

        // when

        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Some good reason',
            },
          ],
        });

        // then
        expect(loadResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).toHaveBeenCalledWith(
          context,
          expect.arrayContaining([
            {
              ...testItem,
              orderControlReason: 'Some good reason',
            },
          ]),
        );
        expect(discardResultData).not.toHaveBeenCalled();
      });

      it('should NOT load if non reportable', async () => {
        // given

        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(false);

        // when

        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Some other good reason',
            },
          ],
        });

        // then
        expect(discardResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).not.toHaveBeenCalled();
      });

      it('should NOT load if canceled per facility', async () => {
        // given

        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(true);

        // when

        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Test(s) canceled per facility',
            },
          ],
        });

        // then
        expect(discardResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).not.toHaveBeenCalled();
      });
    });
  });

  describe('If result type is not covid', () => {
    const message: CanceledTestMessage = {
      type: 'non-covid',
      resultData: testItems as ResultDataDTO[],
    };

    beforeEach(() => {
      discardResultData.mockReset();
      loadResultData.mockReset();
    });

    describe('If corrected cancellation', () => {
      it('should load if reportable, not canceled by client and not canceled by facility', async () => {
        // given
        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(true);

        // when

        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Some good reason',
            },
          ],
        });

        // then
        expect(loadResultData).toHaveBeenCalledTimes(1);
        expect(discardResultData).not.toHaveBeenCalled();
      });

      it('should not load otherwise', async () => {
        // given
        jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(true);

        // when

        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Canceled by Client',
            },
          ],
        });

        // then
        expect(discardResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).not.toHaveBeenCalled();
      });
    });

    describe('Straight cancellation', () => {
      it('should NOT load', async () => {
        // when
        await handleCanceledTest(context, {
          ...message,
          resultData: [
            {
              ...testItem,
              orderControlReason: 'Some good reason',
              resultStatus: 'X',
            },
          ],
        });

        // then
        expect(discardResultData).toHaveBeenCalledTimes(1);
        expect(loadResultData).not.toHaveBeenCalled();
      });
    });
  });
});
