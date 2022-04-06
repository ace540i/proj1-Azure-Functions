import * as placDB from './save-non-eligible-test';
import { INonEligibleMessage, ResultDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';

const nonEligibleTest: Record<string, string | number> = {
  sourceAlertKey: 'A30000',
  requisitionId: 'REQ1234',
  accessionNo: 'ACC00987',
  receivingFacility1: 'A103770',
  patientId: '213',
  compoundTestCode: '123',
  alertCallDataPk: 1,
};

const nonEligibleTestApi: Record<string, string | number> = {
  sourceAlertKey: 'A30000',
  requisitionId: 'REQ1234',
  accessionNumber: 'ACC00987',
  facilityId: 'A103770',
  patientId: '213',
  orderTestCode: '123',
  rrEntityJson: JSON.stringify(nonEligibleTest),
  rejectionReason: 'No classification rule found.',
  timeCreated: '2020-10-04 12:34:12',
};

describe('Method: saveNonEligibleTest()', () => {
  it('should throw error if resultdata is empty', async () => {
    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [],
    };

    expect(async () => await placDB.saveNonEligibleTest(nonEligibleMessage)).rejects.toThrowError(
      'ResultData is empty',
    );
  });

  it('should create new non eligible test if is not found on api', async () => {
    const spy = jest.spyOn(apiClient, 'createOrReplaceNonEligibleTest').mockResolvedValue(nonEligibleTestApi);

    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [(nonEligibleTest as unknown) as ResultDataDTO],
    };

    const data = await placDB.saveNonEligibleTest(nonEligibleMessage);

    expect(spy).toBeCalled();
    expect(data).toMatchObject(nonEligibleTestApi);
  });
});
