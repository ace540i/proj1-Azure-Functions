import * as apiClient from '../../services/api-client';
import { IProblemHubDataDTO, INonEligibleProblem } from '../../types';

export const saveNonEligibleProblem = async (nonEligibleMessage: IProblemHubDataDTO): Promise<INonEligibleProblem> => {
  try {
    const nonEligibleProblem: INonEligibleProblem = {
      requisitionId: nonEligibleMessage.requisitionId,
      accessionNumber: nonEligibleMessage.accessionNumber,
      problemTypeCode: nonEligibleMessage.problemTypeCode,
      patientId: nonEligibleMessage.hlabPatientId,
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
