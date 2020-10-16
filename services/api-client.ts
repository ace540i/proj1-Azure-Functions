import axios from 'axios';
import { trimEnd } from 'lodash';
import { IAlertDTO, ICreateAlertDTO } from '../types';
import { IClassificationRule } from '../TierClassificationFunction/types';
import { IFacilityDetails } from '../types/IFacilityDetails';
import { ISpecimenCondition } from '../types/ISpecimenCondition';

const baseUrl = trimEnd(process.env.API_BASE_URL, '/');

const httpClient = axios.create({
  baseURL: baseUrl,
});

httpClient.defaults.headers.common['Content-Type'] = 'application/json';
httpClient.defaults.headers.common['X-Api-Key'] = process.env.API_KEY;

export const fetchFacilityDetails = async (facilityNumber: string): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/${facilityNumber}`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchFacilityDetailByLocation = async (
  facilityNumber: string,
  location: string,
): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(
      `/api/v1/facilities/locations/${location}/${facilityNumber}`,
    );
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchClassificationRules = async (
  facilityType: number,
  patientType: number,
  testCode: string,
): Promise<IClassificationRule[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/classification-rules/applicable-rules', {
      params: {
        facilityType,
        patientType,
        resultTestCode: testCode,
      },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createAlert = async (alert: ICreateAlertDTO): Promise<IAlertDTO> => {
  try {
    const { data } = await httpClient.post('/api/v1/alerts', alert);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createSpecimenCondition = async (payload: Partial<ISpecimenCondition>): Promise<ISpecimenCondition> => {
  try {
    const { data } = await httpClient.post('/api/v1/specimen-conditions', payload);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};
