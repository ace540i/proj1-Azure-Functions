import { Context } from '@azure/functions';
import * as apiClient from '../../services/api-client';
import { processFacilityGroup } from './index';
import { HLabCancelData, IFacilityDetails } from '../../types';

describe('Function: Handle Cancellation Report / Utils', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const spyApi = {
    generateCancellationReport: jest.spyOn(apiClient, 'generateCancellationReport'),
    fetchActiveFacilityByHlabNum: jest.spyOn(apiClient, 'fetchActiveFacilityByHlabNum'),
  };

  beforeEach(() => {
    spyApi.generateCancellationReport.mockReset();
    spyApi.fetchActiveFacilityByHlabNum.mockReset();
  });

  describe('Function: processFacilityGroup', () => {
    it('should call api with alerts ID for each facility', async () => {
      // Arrange
      spyApi.generateCancellationReport.mockResolvedValue({});
      spyApi.fetchActiveFacilityByHlabNum.mockResolvedValue({
        hlabNum: 'Same-Hlab',
        location: 'East',
      } as IFacilityDetails);

      const cancellationMockData: HLabCancelData[] = [
        {
          hlabCancelDataPk: 1,
          labFk: '1',
          requisitionId: 'req1',
          hlabNumber: 'Same-Hlab',
          fmcNumber: 'Same-FMC',
          facilityName: 'Facility 1',
          patientId: 'patient1',
          patientName: 'Patient Name 1',
          accessionNumber: 'acc1',
          orderTestCode: 'otc1',
          orderTestName: 'otcName1',
          collectionDateTime: '2020-01-01T00:00:00.000Z',
          establishedDateTime: '2020-01-01T00:00:00.000Z',
          refpname: 'doc1',
          condcode: 'cond1',
          condname: 'Code Name 1',
          nonreportable: 1,
          hasbeenreleased: true,
          queueName: 'queue',
          createdDate: '2020-01-01T00:00:00.000Z',
          createdBy: 'Test',
          lastUpdatedDate: '2020-01-01T00:00:00.000Z',
          lastUpdatedBy: 'Test',
        },
        {
          hlabCancelDataPk: 1,
          labFk: '1',
          requisitionId: 'req2',
          hlabNumber: 'Same-Hlab',
          fmcNumber: 'Same-FMC',
          facilityName: 'Facility 1',
          patientId: 'patient2',
          patientName: 'Patient Name 2',
          accessionNumber: 'acc1',
          orderTestCode: 'otc1',
          orderTestName: 'otcName1',
          collectionDateTime: '2020-01-01T00:00:00.000Z',
          establishedDateTime: '2020-01-01T00:00:00.000Z',
          refpname: 'doc1',
          condcode: 'cond1',
          condname: 'Code Name 1',
          nonreportable: 1,
          hasbeenreleased: true,
          queueName: 'queue',
          createdDate: '2020-01-01T00:00:00.000Z',
          createdBy: 'Test',
          lastUpdatedDate: '2020-01-01T00:00:00.000Z',
          lastUpdatedBy: 'Test',
        },
        {
          hlabCancelDataPk: 1,
          labFk: '1',
          requisitionId: 'req3',
          hlabNumber: 'Same-Hlab',
          fmcNumber: 'Same-FMC',
          facilityName: 'Facility 1',
          patientId: 'patient1',
          patientName: 'Patient Name 1',
          accessionNumber: 'acc1',
          orderTestCode: 'otc1',
          orderTestName: 'otcName1',
          collectionDateTime: '2020-01-01T00:00:00.000Z',
          establishedDateTime: '2020-01-01T00:00:00.000Z',
          refpname: 'doc1',
          condcode: 'cond1',
          condname: 'Code Name 1',
          nonreportable: 1,
          hasbeenreleased: true,
          queueName: 'queue',
          createdDate: '2020-01-01T00:00:00.000Z',
          createdBy: 'Test',
          lastUpdatedDate: '2020-01-01T00:00:00.000Z',
          lastUpdatedBy: 'Test',
        },
      ];

      const expectedData = {
        facilityAddress: '8 King Rd, Rockleigh, NJ 07647',
        facilityName: 'Facility 1',
        facilityNumber: 'Same-FMC',
        facilityPhoneNumber: '1-800-522-4662',
        hlabNumber: 'Same-Hlab',
        items: [
          {
            doctor: 'doc1',
            patientName: 'Patient Name 1',
            requisitionId: 'req1',
            testResults: [
              {
                cancellationReason: 'Code Name 1',
                collectionDate: '1/1/2020',
                orderTestName: 'otcName1',
                receivedDate: '1/1/2020',
              },
              {
                cancellationReason: 'Code Name 1',
                collectionDate: '1/1/2020',
                orderTestName: 'otcName1',
                receivedDate: '1/1/2020',
              },
            ],
          },
          {
            doctor: 'doc1',
            patientName: 'Patient Name 2',
            requisitionId: 'req2',
            testResults: [
              {
                cancellationReason: 'Code Name 1',
                collectionDate: '1/1/2020',
                orderTestName: 'otcName1',
                receivedDate: '1/1/2020',
              },
            ],
          },
        ],
        medicalDirector: 'Suresh Gupta, MD',
      };

      // Act
      await processFacilityGroup(context, cancellationMockData);

      // Assert
      expect(spyApi.fetchActiveFacilityByHlabNum).toHaveBeenCalledTimes(1);
      expect(spyApi.generateCancellationReport).toHaveBeenCalledTimes(1);
      expect(spyApi.generateCancellationReport).toHaveBeenCalledWith(expect.objectContaining(expectedData));
    });
  });
});
