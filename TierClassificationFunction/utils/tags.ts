import { IFacilityDetails } from '../../types/IFacilityDetails';
import { ResultDataDTO } from '../../types';

export const computeTags = (facility: IFacilityDetails, groupedResults: ResultDataDTO[]): string[] => {
  const tags = [];

  if (facility.intExtStudy === 'E') {
    tags.push('External');
  }

  if (facility.customPagingNotes) {
    tags.push('CustomPagingNotes');
  }

  if (groupedResults[0] && groupedResults[0].patientType === 'SF') {
    tags.push('Staff');
  }

  if (
    groupedResults[0] &&
    groupedResults[0].resultComments &&
    (groupedResults[0].resultComments.indexOf('Custom Exception') > -1 ||
      groupedResults[0].resultComments.indexOf('Custom Alert') > -1)
  ) {
    tags.push('Custom');
  }

  return tags;
};
