import * as apiClient from '../../services/api-client';
import { IProblemHubDataDTO, ICreateNonEligibleProblem } from '../../types';

export const saveNonEligibleProblem = async (
  nonEligibleMessage: IProblemHubDataDTO,
): Promise<ICreateNonEligibleProblem> => {
  try {
    const nonEligibleProblem: ICreateNonEligibleProblem = {
      requisitionId: nonEligibleMessage.requisitionId,
      accessionNumber: nonEligibleMessage.accessionNumber,
      patientId: nonEligibleMessage.hlabPatientId,
      problemType: nonEligibleMessage.problemTypeCode,
      orderTestCode: nonEligibleMessage.orderTestCode,
      hubEntityJson: JSON.stringify(nonEligibleMessage),
      rejectionReason: 'No match with problem lookup',
    };

    const result = await apiClient.searchNonEligibleProblem(nonEligibleProblem);

    return result?.id
      ? await apiClient.updateNonEligibleProblem(nonEligibleProblem, result.id)
      : await apiClient.createNonEligibleProblem(nonEligibleProblem);
  } catch (e) {
    throw new Error(`Error while saving non-eligible problem ${e.message}`);
  }
};
