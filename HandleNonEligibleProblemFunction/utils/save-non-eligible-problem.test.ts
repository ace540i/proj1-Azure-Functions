import { INonEligibleProblem, IProblemHubDataDTO } from '../../types';
import * as apiClient from '../../services/api-client';
import * as placDB from './save-non-eligible-problem';

const nonEligibleProblemHubData: IProblemHubDataDTO = {
  requisitionId: '03110XM',
  accessionNumber: '600300999',
  hlabPatientId: '8000011111',
  patientName: 'John Doe',
  modalityCode: 'HE',
  patientType: 'ES',
  problemTypeCode: '', // undefined problem type
  problemTypeName: 'Problem Name',
  orderTestCode: '200',
  orderTestName: 'Culture, Blood-2nd Set',
  testComment: 'No',
  hlabFacilityNum: 'B121737',
  labLocation: 'E',
  problemTypeComment: 'Lavender',
  collectionDate: '2018-09-11T00:00:00',
  problemStartDate: '2018-09-11T14:12:27',
  enteredBy: 'Johanne Doe',
  lastUpdatedDate: '2020-11-13T14:52:26.865427',
} as IProblemHubDataDTO;

const nonEligibleProblem: INonEligibleProblem = {
  id: 12,
  requisitionId: '03110XM',
  accessionNumber: 'ACC00987',
  patientId: '213',
  problemType: 'NO',
  orderTestCode: '123',
  hubEntityJson: JSON.stringify(nonEligibleProblemHubData),
  rejectionReason: 'No classification rule found.',
  timeCreated: '2020-10-04 12:34:12',
};

describe('Method: saveNonEligibleProblem()', () => {
  it('should create new non-eligible problem if does not exist in plac db', async () => {
    // Arrange
    const spySearch = jest.spyOn(apiClient, 'searchNonEligibleProblem').mockResolvedValue(null);
    const spy = jest.spyOn(apiClient, 'createNonEligibleProblem').mockResolvedValue(nonEligibleProblem);

    // Act
    const output = await placDB.saveNonEligibleProblem(nonEligibleProblemHubData);

    // Assert
    expect(spySearch).toBeCalled();
    expect(spy).toBeCalled();
    expect(output).toMatchObject(nonEligibleProblem);
  });

  it('should update non-eligible problem if is exists in plac db', async () => {
    // Arrange
    const spySearch = jest.spyOn(apiClient, 'searchNonEligibleProblem').mockResolvedValue(nonEligibleProblem);
    const spy = jest.spyOn(apiClient, 'updateNonEligibleProblem').mockResolvedValue(nonEligibleProblem);

    // Act
    const output = await placDB.saveNonEligibleProblem(nonEligibleProblemHubData);

    expect(spySearch).toBeCalled();
    expect(spy).toBeCalled();
    expect(output).toMatchObject(nonEligibleProblem);
  });

  it('should throw Error if we get an error on the api', async () => {
    // Arrange
    const spy = jest.spyOn(apiClient, 'searchNonEligibleProblem').mockRejectedValue('Error API');

    const output = async () => await placDB.saveNonEligibleProblem(nonEligibleProblemHubData);

    expect(spy).toBeCalled();
    await expect(output).rejects.toThrow();
  });
});
