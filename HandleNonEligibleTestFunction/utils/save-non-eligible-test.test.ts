import * as placDB from './save-non-eligible-test';
import { INonEligibleMessage } from '../../types/INonEligibleMessage';
import { ResultDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';

const nonEligibleTest: Record<string, string> = {
  requisitionId: 'REQ1234',
  accessionNo: 'ACC00987',
  receivingFacility1: 'A103770',
  patientId: '213',
  compoundTestCode: '123',
};

const nonEligibleTestApi: Record<string, string | number> = {
  id: 12,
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
    const spySearch = jest.spyOn(apiClient, 'searchNonEligibleTest').mockResolvedValue(null);
    const spy = jest.spyOn(apiClient, 'createNonEligibleTest').mockResolvedValue(nonEligibleTestApi);

    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [(nonEligibleTest as unknown) as ResultDataDTO],
    };

    const data = await placDB.saveNonEligibleTest(nonEligibleMessage);

    expect(spySearch).toBeCalled();
    expect(spy).toBeCalled();
    expect(data).toMatchObject(nonEligibleTestApi);
  });

  it('should update non eligible test if is found on api', async () => {
    const spySearch = jest.spyOn(apiClient, 'searchNonEligibleTest').mockResolvedValue(nonEligibleTestApi);
    const spy = jest.spyOn(apiClient, 'updateNonEligibleTest').mockResolvedValue(nonEligibleTestApi);

    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [(nonEligibleTest as unknown) as ResultDataDTO],
    };

    const data = await placDB.saveNonEligibleTest(nonEligibleMessage);

    expect(spySearch).toBeCalled();
    expect(spy).toBeCalled();
    expect(data).toMatchObject(nonEligibleTestApi);
  });

  it('should throw Error if we get an error on the api', async () => {
    const spy = jest.spyOn(apiClient, 'searchNonEligibleTest').mockRejectedValue(new Error('Error API'));

    const nonEligibleMessage: INonEligibleMessage = {
      reason: 'No classification rule found.',
      resultData: [(nonEligibleTest as unknown) as ResultDataDTO],
    };

    expect(spy).toBeCalled();
    expect(async () => await placDB.saveNonEligibleTest(nonEligibleMessage)).rejects.toThrow('Error API');
  });
});
