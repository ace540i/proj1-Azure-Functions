import { IFacilityDetails } from '../../../types/IFacilityDetails';

export const setDefaultTimeZoneIfEmpty = (facility: IFacilityDetails): string => {
  if (!facility.timeZone || facility.timeZone === '') {
    return 'America/New_York';
  }

  return facility.timeZone;
};
