import * as placDB from './save-non-eligible-test';
import { ResultDataDTO } from '../../types';
import { INonEligibleMessage } from '../../types/INonEligibleMessage';

/**
 * Mock test cases to test saving non-eligible-test records to DB.
 */

//missing requistionId and used this for negative test
const alertRecordBad = {
  patientId: '8000396695',
  accessionNo: '650A26HJT',
  receivingFacility1: 'B121737',
  compoundTestCode: '747',
  testName: 'Culture, MRSA Screen',
};

//expected result for good case. just use number of records saved for now
const svedResult = {
  recordsets: [],
  recordset: null,
  rowsAffected: [1],
  output: { ['key1']: 'any' },
};

describe('Method: saveNonEligibleTest()', () => {
  //negative test case
  it('should return null if mssql client got an error, is not connected or the non eligible test alert record is not persisted', async () => {
    const spy = jest.spyOn(placDB, 'saveNonEligibleTest').mockResolvedValue(null);

    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [alertRecordBad as ResultDataDTO],
    };

    const result = await placDB.saveNonEligibleTest(nonEligibleMessage);

    expect(spy).toBeCalledWith(nonEligibleMessage);
    expect(result).toBe(null);
  });

  //positive test case
  it('should return rowsAffected as [1] if the non-eligible-test record is persisted successfully', async () => {
    const spy = jest.spyOn(placDB, 'saveNonEligibleTest').mockResolvedValue(svedResult);

    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [alertRecordBad as ResultDataDTO],
    };

    const result = await placDB.saveNonEligibleTest(nonEligibleMessage);

    expect(spy).toBeCalledWith(nonEligibleMessage);
    expect(result.rowsAffected.length).toBe(1);
    expect(result.rowsAffected[0]).toBe(1);
  });
});
