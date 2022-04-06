import { Context } from '@azure/functions';
import { mock } from 'jest-mock-extended';
import moment from 'moment-timezone';
import physiciansDataImporter from './index';
import * as apiCorp from '../services/api-corp';
import * as apiClient from '../services/api-client';
import { ICorpPhysicianDTO, IPhysicianDTO } from '../types';

describe('handleRightFaxJobStatus function', () => {
  const context = mock<Context>();
  context.log.info = jest.fn();
  context.log.error = jest.fn();

  const spyApi = {
    queryPhysicians: jest.spyOn(apiClient, 'queryPhysicians'),
    updatePhysician: jest.spyOn(apiClient, 'updatePhysician'),
  };

  const spyCorp = {
    getProvidersByNpi: jest.spyOn(apiCorp, 'getProvidersByNpi'),
  };

  const spyLogger = {
    error: jest.spyOn(context.log, 'error'),
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should skip iteration if providers are not found with given npi', async () => {
    // Arrange
    spyApi.queryPhysicians.mockResolvedValue([{ id: 1, npi: '1111111111' } as IPhysicianDTO]);
    spyCorp.getProvidersByNpi.mockRejectedValue({});

    // Act
    await physiciansDataImporter(context);

    // Assert
    expect(spyApi.queryPhysicians).toBeCalledTimes(1);
    expect(spyCorp.getProvidersByNpi).toBeCalledTimes(1);
    expect(spyLogger.error).toHaveBeenCalled();
    expect(spyApi.updatePhysician).not.toHaveBeenCalled();
  });

  it('should skip iteration if providers are empty with given npi', async () => {
    // Arrange
    spyApi.queryPhysicians.mockResolvedValue([{ id: 1, npi: '1111111111' } as IPhysicianDTO]);
    spyCorp.getProvidersByNpi.mockResolvedValue({ providers: [] });

    // Act
    await physiciansDataImporter(context);

    // Assert
    expect(spyApi.queryPhysicians).toBeCalledTimes(1);
    expect(spyCorp.getProvidersByNpi).toBeCalledTimes(1);
    expect(spyApi.updatePhysician).not.toHaveBeenCalled();
  });

  it('should map provider to physician object and update it', async () => {
    // Arrange
    moment.now = jest.fn().mockReturnValue(moment.utc('2021-01-01T00:00:00.000Z').valueOf());
    spyApi.queryPhysicians.mockResolvedValue([{ id: 1, npi: '1111111111' } as IPhysicianDTO]);
    spyCorp.getProvidersByNpi.mockResolvedValue({
      providers: [
        {
          firstName: 'John',
          middleName: 'M',
          lastName: 'Doe',
          npi: '1111111111',
          phoneWork: '(111) 111-1111',
          phoneFax: '(111) 111-1111',
          practiceGrpName: 'Test',
          providerType: 'PHYSICIAN',
          city: 'City',
          state: 'State',
          salutation: 'Dr',
          zip: '111111',
        } as ICorpPhysicianDTO,
      ],
    });
    spyApi.updatePhysician.mockResolvedValue({ id: 1, npi: '1111111111' } as IPhysicianDTO);

    // Act
    await physiciansDataImporter(context);

    // Assert
    expect(spyApi.queryPhysicians).toBeCalledTimes(1);
    expect(spyCorp.getProvidersByNpi).toBeCalledTimes(1);
    expect(spyLogger.error).not.toHaveBeenCalled();
    expect(spyApi.updatePhysician).toHaveBeenCalledTimes(1);
    expect(spyApi.updatePhysician).toHaveBeenCalledWith(1, {
      city: 'City',
      dateSyncedWithCorp: '2021-01-01T00:00:00.000Z',
      fax: '(111) 111-1111',
      firstName: 'John',
      fullName: 'John M Doe',
      lastName: 'Doe',
      middleName: 'M',
      npi: '1111111111',
      pgName: 'Test',
      phone: '(111) 111-1111',
      staffType: 'PHYSICIAN',
      state: 'State',
      title: 'Dr',
      zip: '111111',
    });
  });
});
