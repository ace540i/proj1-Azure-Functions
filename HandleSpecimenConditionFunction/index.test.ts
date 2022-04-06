import { Context } from '@azure/functions';
import moment from 'moment-timezone';
import handleSpecimenCondition from './index';
import * as apiClient from '../services/api-client';
import { ResultDataDTO } from '../types';
import { ISpecimenCondition } from '../types/ISpecimenCondition';

describe('Function: Handle Specimen Condition', () => {
  const context: Context = ({
    log: {
      verbose: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    },
  } as unknown) as Context;

  const spyApi = {
    createOrReplaceSpecimenCondition: jest
      .spyOn(apiClient, 'createOrReplaceSpecimenCondition')
      .mockResolvedValue({} as ISpecimenCondition),
    createSpecimenCondition: jest.spyOn(apiClient, 'createSpecimenCondition').mockResolvedValue(null),
    getExistingSpecimenCondition: jest.spyOn(apiClient, 'getExistingSpecimenCondition').mockResolvedValue(null),
    updateSpecimenCondition: jest.spyOn(apiClient, 'updateSpecimenCondition').mockResolvedValue(null),
  };

  it('should call api method with correct payload', async () => {
    // given
    const resultData = {
      alertCallDataPk: 534,
      requisitionId: 'REQ123',
      accessionNumber: 'ACC456',
      patientId: 'PAT888',
      orderTestCode: 'SCIS',
      resultTestCode: 'SC7',
      orderTestName: 'Some test',
      textualResultFull: 'Some comment',
      createdDate: moment.utc('2022-03-19T09:00:00.000Z').valueOf().toString(),
      lastUpdatedDate: moment.utc('2022-03-19T09:00:00.000Z').valueOf().toString(),
    } as ResultDataDTO;

    // when
    await handleSpecimenCondition(context, resultData);

    // then
    expect(spyApi.createOrReplaceSpecimenCondition).toHaveBeenCalledWith({
      specimenConditionKey: 534,
      requisitionId: 'REQ123',
      accessionNumber: 'ACC456',
      patientId: 'PAT888',
      orderTestCode: 'SCIS',
      resultTestCode: 'SC7',
      specimenName: 'Some test',
      comment: 'Some comment',
      hubTimeCreated: moment.utc('2022-03-19T09:00:00.000Z').valueOf().toString(),
      hubTimeUpdated: moment.utc('2022-03-19T09:00:00.000Z').valueOf().toString(),
    });
  });

  // this test became useless and should be removed since 'createOrReplaceSpecimenCondition' api
  // replace createSpecimenCondition and updateSpecimenCondition API's
  /*describe('Preventing duplicates', () => {
    let resultData: ResultDataDTO;

    beforeEach(() => {
      spyApi.getExistingSpecimenCondition.mockReset();
      spyApi.updateSpecimenCondition.mockReset();
      spyApi.createSpecimenCondition.mockReset();

      resultData = {
        alertCallDataPk: 534,
        requisitionId: 'REQ123',
        accessionNumber: 'ACC456',
        patientId: 'PAT888',
        orderTestCode: 'SCIS',
        resultTestCode: 'SC7',
        orderTestName: 'Some test',
        textualResultFull: 'Some comment',
      } as ResultDataDTO;
    });

    it('should call method to search for existing entries', async () => {
      // when
      await handleSpecimenCondition(context, resultData);

      // then
      expect(spyApi.getExistingSpecimenCondition).toHaveBeenCalledTimes(1);
      expect(spyApi.getExistingSpecimenCondition).toHaveBeenCalledWith({
        requisitionId: 'REQ123',
        accessionNumber: 'ACC456',
        patientId: 'PAT888',
        orderTestCode: 'SCIS',
        resultTestCode: 'SC7',
      });
    });

    describe('When an existing result has been fetched', () => {
      it('should call method to update specimen condition', async () => {
        // given

        spyApi.getExistingSpecimenCondition.mockResolvedValue({
          id: 98765,
          specimenConditionKey: 534,
          requisitionId: 'REQ123',
          accessionNumber: 'ACC456',
          patientId: 'PAT888',
          orderTestCode: 'SCIS',
          resultTestCode: 'SC7',
          specimenName: 'Icteric Sample',
          comment: 'Specimen is icteric. Some test results may be affected.',
          hubTimeUpdated: moment.utc().toISOString(),
        });

        // when
        await handleSpecimenCondition(context, resultData);

        // then
        expect(spyApi.createSpecimenCondition).toHaveBeenCalledTimes(1);

        expect(spyApi.createSpecimenCondition).toHaveBeenCalledWith({
          id: 98765,
          specimenConditionKey: 534,
          requisitionId: 'REQ123',
          accessionNumber: 'ACC456',
          patientId: 'PAT888',
          orderTestCode: 'SCIS',
          resultTestCode: 'SC7',
          specimenName: 'Some test',
          comment: 'Some comment',
        });
      });

      it('should not call method create method', async () => {
        // given

        spyApi.getExistingSpecimenCondition.mockResolvedValue({
          id: 98765,
          specimenConditionKey: 534,
          requisitionId: 'REQ123',
          accessionNumber: 'ACC456',
          patientId: 'PAT888',
          orderTestCode: 'SCIS',
          resultTestCode: 'SC7',
          specimenName: 'Icteric Sample',
          comment: 'Specimen is icteric. Some test results may be affected.',
          hubTimeCreated: moment.utc().toISOString(),
          hubTimeUpdated: moment.utc().toISOString(),
        });

        // when
        await handleSpecimenCondition(context, resultData);

        // then
        expect(spyApi.createSpecimenCondition).not.toHaveBeenCalled();
      });
    });
  });*/
});
