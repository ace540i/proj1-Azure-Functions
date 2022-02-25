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
    createSpecimenCondition: jest
      .spyOn(apiClient, 'createSpecimenCondition')
      .mockResolvedValue({} as ISpecimenCondition),
    getExistingSpecimenCondition: jest.spyOn(apiClient, 'getExistingSpecimenCondition').mockResolvedValue(null),
    updateSpecimenCondition: jest.spyOn(apiClient, 'updateSpecimenCondition').mockResolvedValue(null),
  };

  it('should call api method with correct payload', async () => {
    // given
    const resultData = {
      requisitionId: 'REQ123',
      accessionNumber: 'ACC456',
      patientId: 'PAT888',
      orderTestCode: 'SCIS',
      resultTestCode: 'SC7',
      orderTestName: 'Some test',
      textualResultFull: 'Some comment',
    } as ResultDataDTO;

    // when
    await handleSpecimenCondition(context, resultData);

    // then
    expect(spyApi.createSpecimenCondition).toHaveBeenCalledWith({
      requisitionId: 'REQ123',
      accessionNumber: 'ACC456',
      patientId: 'PAT888',
      orderTestCode: 'SCIS',
      resultTestCode: 'SC7',
      specimenName: 'Some test',
      comment: 'Some comment',
    });
  });

  describe('Preventing duplicates', () => {
    let resultData: ResultDataDTO;

    beforeEach(() => {
      spyApi.getExistingSpecimenCondition.mockReset();
      spyApi.updateSpecimenCondition.mockReset();
      spyApi.createSpecimenCondition.mockReset();

      resultData = {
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
          specimenConditionKey: 2,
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
        expect(spyApi.updateSpecimenCondition).toHaveBeenCalledTimes(1);

        expect(spyApi.updateSpecimenCondition).toHaveBeenCalledWith({
          id: 98765,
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
          specimenConditionKey: 2,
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
        expect(spyApi.createSpecimenCondition).not.toHaveBeenCalled();
      });
    });
  });
});
