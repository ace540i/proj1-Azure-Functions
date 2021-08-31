import { getMicroResultDataDto, getResultDataDto } from '../test-data/alerts';
import { getAlertUniqueKey } from './alerts';

describe('getAlertuniquekey()', () => {
  it('should return a composed key for micro test categor test result', () => {
    const testResultDto = getMicroResultDataDto();
    const { requisitionId, patientId, accessionNumber, orderTestCode } = testResultDto;
    const key = getAlertUniqueKey(testResultDto);
    expect(key).toEqual(`${requisitionId}_${accessionNumber}_${orderTestCode}`);
  });
  it('should return a alert call data PK for non micro test result', () => {
    const testResultDto = getResultDataDto();
    const { alertCallDataPk } = testResultDto;
    const key = getAlertUniqueKey(testResultDto);
    expect(key).toEqual(alertCallDataPk.toString());
  });
});
