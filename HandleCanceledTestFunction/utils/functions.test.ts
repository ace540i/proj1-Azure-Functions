import { isCancellationReasonReportable } from './functions';

describe('HandleCanceledTest / utils / functions', () => {
  describe('Method: isCancellationReasonReportable', () => {
    it('should return false if reason is in ignore list', () => {
      // given
      const reason = 'Non reportable cancellation';

      // when
      const output = isCancellationReasonReportable(reason);

      // then
      expect(output).toBeFalsy();
    });

    it('should return true if reason is NOT in ignore list', () => {
      // given
      const reason = 'Some other reason';

      // when
      const output = isCancellationReasonReportable(reason);

      // then
      expect(output).toBeTruthy();
    });
  });
});
