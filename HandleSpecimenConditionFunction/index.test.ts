import { Context } from '@azure/functions';
import handleSpecimenCondition from './index';
import * as apiClient from '../services/api-client';
import { ResultDataDTO } from '../types';
import { ISpecimenCondition } from '../types/ISpecimenCondition';

describe('Function: Handle Specimen Condition', () => {
  const context: Context = ({
    log: jest.fn(),
  } as unknown) as Context;

  const spyApi = {
    createSpecimenCondition: jest
      .spyOn(apiClient, 'createSpecimenCondition')
      .mockResolvedValue({} as ISpecimenCondition),
  };

  it('should call api method with correct payload', async () => {
    // given
    const resultData = {
      requisitionId: 'REQ123',
      accessionNo: 'ACC456',
      patientId: 'PAT888',
      compoundTestCode: 'SCIS',
      testCode: 'SC7',
      testName: 'Some test',
      textualNumericResult: 'Some comment',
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
});
