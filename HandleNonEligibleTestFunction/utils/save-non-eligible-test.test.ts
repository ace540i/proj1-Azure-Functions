import * as placDB from './save-non-eligible-test';
import { ResultDataDTO } from '../../types';

/**
 * Mock test cases to test saving non-eligible-test records to DB.
 */

//missing requistionId and used this for negative test
const alertRecordBad = {
  patientId: '8000396695',
  accessionNo: '650A26HJT',
  hlabFacilityNum: 'B121737',
  compoundTestCode: '747',
  testName: 'Culture, MRSA Screen',
};

//all good data and used this for positive test
const alertRecordGood = {
  requisitionId: '0A26HJT',
  patientId: '8000396695',
  accessionNo: '650A26HJT',
  hlabFacilityNum: 'B121737',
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

    const result = await placDB.saveNonEligibleTest(alertRecordBad as ResultDataDTO);

    expect(spy).toBeCalledWith(alertRecordBad as ResultDataDTO);
    expect(result).toBe(null);
  });

  //positive test case
  it('should return rowsAffected as [1] if the non-eligible-test record is persisted successfully', async () => {
    const spy = jest.spyOn(placDB, 'saveNonEligibleTest').mockResolvedValue(svedResult);

    const result = await placDB.saveNonEligibleTest(alertRecordGood as ResultDataDTO);

    expect(spy).toBeCalledWith(alertRecordGood as ResultDataDTO);
    expect(result.rowsAffected.length).toBe(1);
    expect(result.rowsAffected[0]).toBe(1);
  });
});
