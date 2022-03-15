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
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const message: CanceledTestMessage = {
    resultData: testItems as ResultDataDTO[],
  };

  const discardResultData = jest.spyOn(functions, 'discardResultData').mockResolvedValue();
  const loadResultData = jest.spyOn(functions, 'loadResultData').mockResolvedValue();

  beforeEach(() => {
    discardResultData.mockReset();
    loadResultData.mockReset();
  });

  describe('Straight cancellation', () => {
    it('should discard data if not reportable', async () => {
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
            resultComment: 'the released value of was canceled on 234 343',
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
            resultComment: 'the released value of was canceled on 234 343',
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

    it('should NOT load if regular result with comment is null', async () => {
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
            resultComment: null,
          },
        ],
      });

      // then
      expect(discardResultData).toHaveBeenCalledTimes(1);
      expect(loadResultData).not.toHaveBeenCalled();
    });
  });

  describe('If corrected cancellation', () => {
    it('should load if reportable, not canceled by client and not canceled by facility with covid and regular items', async () => {
      // given
      jest.spyOn(functions, 'isCancellationReasonReportable').mockReturnValue(true);
      const covidTestItem = { ...testItem, resultTestCode: 'RZ83' } as ResultDataDTO;

      // when
      await handleCanceledTest(context, {
        resultData: [
          {
            ...covidTestItem,
            orderControlReason: 'Some good reason',
          },
          {
            ...testItem,
            orderControlReason: 'Some good reason',
            resultComment: 'SOME data \n\r the released value of was canceled on 234 343',
          },
          {
            ...testItem,
            orderControlReason: 'Some good reason',
          },
        ],
      });

      // then
      expect(loadResultData).toHaveBeenCalledTimes(2);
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
});
