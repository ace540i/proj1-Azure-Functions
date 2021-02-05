import { IFacilityDetails } from '../types/IFacilityDetails';
import * as apiClient from '../services/api-client';
import { locationMapper } from './mapper/location';
import { getFacilityTypeValue } from '../TierClassificationFunction/utils/enum-mappers';

export interface IFacilityInfoResponse {
  facility: IFacilityDetails;
  facilityType: number;
}

export const getFacilityInfo = async (
  facilityId: string,
  eastWestFlag: 'SW' | 'SE' | 'SS',
): Promise<IFacilityInfoResponse> => {
  try {
    const facility = await apiClient.fetchFacilityDetailByLocation(facilityId, locationMapper[eastWestFlag] as string);
    const facilityType: number = getFacilityTypeValue(facility.intExtStudy as string);

    return { facility, facilityType };
  } catch (e) {
    throw new Error(`Can not fetch facility info for ID: ${facilityId} and location ${location}`);
  }
};
