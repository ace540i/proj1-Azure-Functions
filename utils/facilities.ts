import { IFacilityDetails } from '../types/IFacilityDetails';
import * as apiClient from '../services/api-client';
import { getFacilityTypeValue } from '../TierClassificationFunction/utils/enum-mappers';

export interface IFacilityInfoResponse {
  facility: IFacilityDetails;
  facilityType: number;
}

export const getFacilityInfo = async (facilityId: string, hlabAccountNum = ''): Promise<IFacilityInfoResponse> => {
  try {
    const facility = await apiClient.getFacilityByHlabNumAndAccountNum(facilityId, hlabAccountNum);
    const facilityType: number = getFacilityTypeValue(facility.intExtStudy as string);

    return { facility, facilityType };
  } catch (e) {
    throw new Error(`Can not fetch facility info for ID: ${facilityId}`);
  }
};

export type LocationName = 'E' | 'W' | 'S' | 'east' | 'west' | 'south';
type LocationMacroInformation = {
  director: string;
  address: string;
  phoneNumber: string;
};

export const getLocationMacroInformation = (locationName: LocationName): LocationMacroInformation => {
  if (locationName.toLowerCase()[0] === 'e') {
    return facilityMacroInformation.east;
  }
  if (locationName.toLowerCase()[0] === 'w') {
    return facilityMacroInformation.west;
  }
  if (locationName.toLowerCase()[0] === 's') {
    return facilityMacroInformation.south;
  }
};

export const facilityMacroInformation: Record<'east' | 'west' | 'south', LocationMacroInformation> = {
  east: {
    director: 'Suresh Gupta, MD',
    address: '8 King Rd, Rockleigh, NJ 07647',
    phoneNumber: '1-800-522-4662',
  },
  west: {
    director: 'Claude Burdick, MD',
    address: '525 Sycamore Drive, Milpitas, CA 95035',
    phoneNumber: '1-800-433-3773',
  },
  south: {
    director: 'Alex Ryder, MD',
    address: '1280 Stateline Road East, Southaven, MS 38671',
    phoneNumber: '1-877-334-0021',
  },
};

//if a facility is part of this list of corporation acronyms, it should be candidate for covid19 negative results
export const INCLUSION_CORP_ACRONYMS_LIST: string[] = [];

// This hack is helpful to have multiple values of the constants during testing
export const inclusionCorporationsAcronymsList = () => {
  return INCLUSION_CORP_ACRONYMS_LIST;
};
