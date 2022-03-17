import { ICreateProblemLogDTO, IFacilityDetails, IProblemHubDataDTO, IProblemTypeLookup } from '../../types';
import { createPlacProblemEntity } from './mapper-plac-problem';

const facilityData: IFacilityDetails = {
  facilityNum: '30281',
  location: 'E',
  intExtStudy: 'I',
  hlabNum: 'B121737',
} as IFacilityDetails;

const problemLookupData: IProblemTypeLookup = {
  initialStatus: 1,
  workflowType: 1,
  initialDepartment: 1,
} as IProblemTypeLookup;

const problemHubData: IProblemHubDataDTO = {
  requisitionId: '03110XM',
  accessionNumber: '600300999',
  patientId: '8000011111',
  patientName: 'John Doe',
  modalityCode: 'HE',
  patientType: 'ES',
  problemTypeCode: 'DDOV',
  problemTypeName: 'Problem Name',
  patientDob: '07-MAR-79',
  orderTestCode: '200',
  orderTestName: 'Culture, Blood-2nd Set',
  testComment: 'No',
  hlabFacilityNum: 'B121737',
  labLocation: 'E',
  problemTypeComment: 'Lavender',
  collectionDate: '2018-09-11T00:00:00',
  problemStartDate: '2018-09-11T14:12:27',
  enteredBy: 'Johanne Doe',
  createdDate: '2020-11-13T14:52:26.865Z',
  lastUpdatedDate: '2020-11-13T14:52:26.865Z',
} as IProblemHubDataDTO;

const problemPlacData: ICreateProblemLogDTO = {
  requisitionId: '03110XM',
  accessionNumber: '600300999',
  patientId: '8000011111',
  patientName: 'John Doe',
  patientModality: 1,
  patientType: 2,
  patientDateOfBirth: '07-MAR-79',
  problemType: 3,
  problemTypeName: 'Problem Name',
  orderTestCode: '200',
  orderTestName: 'Culture, Blood-2nd Set',
  testComment: 'No',
  hlabFacilityNumber: 'B121737',
  labLocation: 0,
  userComment: 'Lavender',
  collectionDateTime: '2018-09-11T00:00:00.000Z',
  problemStartDateTime: '2018-09-11T14:12:27.000Z',
  createdBy: 'Johanne Doe',
  hubTimeCreated: '2020-11-13T14:52:26.865Z',
  hubLastUpdateTime: '2020-11-13T14:52:26.865Z',
} as ICreateProblemLogDTO;

describe('Method: createPlacProblemEntity()', () => {
  it('should return ICreateProblemLogDTO using hub problem data, facility data and lookup data', async () => {
    expect(createPlacProblemEntity(problemHubData, facilityData, problemLookupData)).toMatchObject(problemPlacData);
  });
});
