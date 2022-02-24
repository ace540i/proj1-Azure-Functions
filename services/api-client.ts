import axios from 'axios';
import { Agent as HttpAgent } from 'http';
import { Agent as HttpsAgent } from 'https';
import { trimEnd } from 'lodash';
import { PdfCancellationReportData } from '../GenerateCancellationReport/types';
import { IClassificationRule } from '../TierClassificationFunction/types';
import { cacheAndReuseAdapter } from '../TierClassificationFunction/utils/cache';
import {
  HubDataImportParamsEnum,
  IACTestResult,
  IAlertDTO,
  IAlertHistoryItemDTO,
  ICreateAlertDTO,
  ICreateAlertHistoryItemDTO,
  ICreateImmediatePdf,
  ICreateNonEligibleProblem,
  ICreatePlPdf,
  ICreateProblemLogDTO,
  ICreateSummaryPdf,
  IFacilityDetails,
  IHubDataImportParamDTO,
  ILockedFacilityDTO,
  ILockedProblemsDTO,
  INonEligibleProblem,
  IOperatingHoursDTO,
  IPhysicianDTO,
  IProblemLogDTO,
  IProblemTypeLookup,
  ProblemStatusEnum,
  ProblemStatusReasonEnum,
  ProblemTypesEnum,
} from '../types';
import { IApplicationException } from '../types/IApplicationException';
import { IIncontactCallLogDTO } from '../types/InContactCallLog';
import { InContactCallStatusEnum } from '../types/InContactCallStatusEnum';
import { INonEligibleTest } from '../types/INonEligibleTest';
import { ISpecimenCondition } from '../types/ISpecimenCondition';
import { IRightFax, IRightFaxJob, RightFax } from '../types/RightFax';

const baseUrl = trimEnd(process.env.API_BASE_URL, '/');
const rightFaxBaseUrl = trimEnd(process.env.RIGHT_FAX_API_BASE_URL, '/');

/* limit the number of http connections created (avoid repeting long process)
 * creationg a pool of connection (256 per host per client)
 */
const httpAgent = new HttpAgent({ keepAlive: true, keepAliveMsecs: 30000 });
const httpsAgent = new HttpsAgent({ keepAlive: true, keepAliveMsecs: 30000 });
const httpClient = axios.create({
  baseURL: baseUrl,
  httpAgent,
  httpsAgent,
});

const rightFaxApiClient = axios.create({
  baseURL: rightFaxBaseUrl,
  auth: {
    username: process.env.RIGHT_FAX_API_USERNAME,
    password: process.env.RIGHT_FAX_API_PASSWORD,
  },
});

httpClient.defaults.headers.common['Content-Type'] = 'application/json';
httpClient.defaults.headers.common['X-Api-Key'] = process.env.API_KEY;

export const getActiveRightFaxJobs = async (): Promise<IRightFaxJob[]> => {
  try {
    const { data } = await httpClient.get<IRightFaxJob[]>('/api/v1/right-fax-jobs/actives');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getPendingRightFaxJobs = async (fromDate: string, toDate: string): Promise<IRightFaxJob[]> => {
  try {
    const { data } = await httpClient.get<IRightFaxJob[]>('/api/v1/right-fax-jobs/pending', {
      params: { fromDate, toDate },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const emailRightFaxJobs = async (ids: number[]): Promise<{ status: 'success' }> => {
  try {
    const { data } = await httpClient.post('/api/v1/right-fax-jobs/email/jobs', { ids });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateRightFaxJobStatus = async (id: number, body: { status: string }): Promise<IRightFaxJob> => {
  try {
    const { data } = await httpClient.patch<IRightFaxJob>(`/api/v1/right-fax-jobs/${id}/status`, body);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getRightFaxStatus = async (jobIdentifier: string): Promise<IRightFax> => {
  try {
    const { data } = await rightFaxApiClient.get<IRightFax>(
      `/Documents?faxUniqueId=${jobIdentifier}&includeAllDelegates=true`,
    );
    return data;
  } catch (e) {
    throw new Error(`RightFax API Error: ${e.message}`);
  }
};

export const fetchFacilityDetails = async (facilityNumber: string): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/${facilityNumber}`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchActiveFacilityByHlabNum = async (hlabNum: string): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/${hlabNum}/active`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchPrimaryFacilityByHlabNum = async (hlabNum: string): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/${hlabNum}/primary`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchFacilityDetailByLocation = async (hlabNum: string, location: string): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/locations/${location}/${hlabNum}`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getFacilityByHlabNumAndAccountNum = async (
  hlabNum: string,
  hlabAccountNum = '',
): Promise<IFacilityDetails> => {
  try {
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/account/${hlabNum}/${hlabAccountNum}`, {
      adapter: cacheAndReuseAdapter,
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const emailMissingFacilityPrintFaxNumbers = async (hlabNums: string[]): Promise<{ status: 'success' }> => {
  try {
    const { data } = await httpClient.post('/api/v1/facilities/email/missing-print-fax', { hlabNums });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

/**
 * Fetch Tier classification rules by,
 * 1) facility type
 * 2) patient type
 * 3) Test or Analyte code
 * 4) Test or Analyte code Type
 * @param facilityType
 * @param patientType
 * @param testCode
 * @param codeType
 */
export const fetchClassificationRules = async (
  facilityType: number,
  patientType: number,
  testCode: string,
  codeType: string,
): Promise<IClassificationRule[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/classification-rules/applicable-rules', {
      params: {
        facilityType,
        patientType,
        resultTestCode: testCode,
        codeType,
      },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchAllTestClassificationRules = async (
  limit: number,
  offset: number,
): Promise<IClassificationRule[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/classification-rules/test-rules', {
      params: {
        limit,
        offset,
      },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchExceptionRules = async (
  facilityType: number,
  patientType: number,
  testCode: string,
  codeType: string,
): Promise<IClassificationRule[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/exception-rules/applicable-rules', {
      params: {
        facilityType,
        patientType,
        resultTestCode: testCode,
        codeType,
      },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchAllTestExceptionRules = async (limit: number, offset: number): Promise<IClassificationRule[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/exception-rules/test-rules', {
      params: {
        limit,
        offset,
      },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getUnReportedHCVAlerts = async (): Promise<{ id: number; hlabFacilityNumber: string }[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/alerts/hcv/search');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const searchExistingAlert = async (key: string): Promise<IAlertDTO | null> => {
  try {
    const { data } = await httpClient.get(`/api/v1/alerts/search/alert`, {
      params: {
        key,
        relations: ['testResults', 'historyEntries'],
      },
    });
    return data;
  } catch (e) {
    if (e.response && e.response.status === 404) {
      return null;
    }

    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateAlert = async (id: number, alert: ICreateAlertDTO): Promise<IAlertDTO> => {
  try {
    const { data } = await httpClient.put(`/api/v1/alerts/${id}`, alert);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createOrReplaceAlerts = async (alerts: ICreateAlertDTO[]): Promise<IAlertDTO[]> => {
  try {
    const { data } = await httpClient.patch(`/api/v1/alerts`, { alerts });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createAlertHistoryItem = async ({
  alertId,
  ...payload
}: ICreateAlertHistoryItemDTO): Promise<IAlertHistoryItemDTO> => {
  try {
    const { data } = await httpClient.post(`/api/v1/alerts/${alertId}/history`, payload);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createOrReplaceTestResults = async (
  alertId: number,
  testResults: IACTestResult[],
): Promise<IACTestResult[]> => {
  try {
    const { data } = await httpClient.patch(`/api/v1/test-results/`, { alertId, testResults });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export type TSpecimenConditionIdentifiers = Pick<
  ISpecimenCondition,
  'requisitionId' | 'accessionNumber' | 'patientId' | 'orderTestCode' | 'resultTestCode'
>;

export const getExistingSpecimenCondition = async (
  identifiers: TSpecimenConditionIdentifiers,
): Promise<ISpecimenCondition> => {
  try {
    const { data } = await httpClient.get(
      `/api/v1/specimen-conditions/requisition/${identifiers.requisitionId}/accession/${identifiers.accessionNumber}/patient/${identifiers.patientId}/order-test-code/${identifiers.orderTestCode}/result-test-code/${identifiers.resultTestCode}`,
    );
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getSpecimenConditionBySpecCondKey = async (specimenConditionKey: number): Promise<ISpecimenCondition> => {
  try {
    const { data } = await httpClient.get(`/api/v1/specimen-conditions/specimenConditionKey/${specimenConditionKey}`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createOrReplaceSpecimenCondition = async (
  payload: Partial<ISpecimenCondition>,
): Promise<ISpecimenCondition> => {
  try {
    const { data } = await httpClient.patch('/api/v1/specimen-conditions', payload);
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

export const updateSpecimenCondition = async (payload: ISpecimenCondition): Promise<ISpecimenCondition> => {
  try {
    const { data } = await httpClient.put(`/api/v1/specimen-conditions/${payload.id}`, payload);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createOrReplaceNonEligibleTest = async (
  nonEligibleTest: INonEligibleTest,
): Promise<Record<string, unknown>> => {
  try {
    const { data } = await httpClient.post('/api/v1/non-eligible-tests/merges', nonEligibleTest);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getLastUpdatedProblem = async (): Promise<IProblemLogDTO | null> => {
  try {
    const { data } = await httpClient.get('/api/v1/problems/last-updated');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const queryActiveProblems = async (
  params: Partial<{
    requisitionId: string;
    accessionNumber: string;
    problemType: ProblemTypesEnum;
    orderTestCode: string;
  }>,
): Promise<IProblemLogDTO[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/problems/query/active', { params });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const patchProblemStatus = async (payload: {
  problemIds: number[];
  problemStatus: ProblemStatusEnum;
  problemStatusReason: ProblemStatusReasonEnum;
  userNotes?: string;
  department?: number;
}): Promise<IProblemLogDTO[]> => {
  try {
    const { data } = await httpClient.patch('/api/v1/problems/status', payload);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createProblem = async (problem: ICreateProblemLogDTO): Promise<IProblemLogDTO> => {
  try {
    const { data } = await httpClient.post('/api/v1/problems', problem);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getProblemById = async (id: number): Promise<IProblemLogDTO | null> => {
  try {
    const { data } = await httpClient.get(`/api/v1/problems/${id}`);
    return data;
  } catch (e) {
    if (e.response && e.response.status === 404) {
      return null;
    }

    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getExistingProblem = async (problem: ICreateProblemLogDTO): Promise<IProblemLogDTO | null> => {
  try {
    const { orderTestCode, accessionNumber, problemType, requisitionId } = problem;
    const { data } = await httpClient.get(
      `/api/v1/problems/requisition/${requisitionId}/accession/${accessionNumber}/problemType/${problemType}/order-test-code/${orderTestCode}`,
    );
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateProblem = async (id: number, problem: ICreateProblemLogDTO): Promise<IProblemLogDTO> => {
  try {
    const { data } = await httpClient.put(`/api/v1/problems/${id}`, problem);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchAllLookupItems = async (): Promise<IProblemTypeLookup[]> => {
  try {
    const { data } = await httpClient.get(`/api/v1/problem-type-lookups`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createNonEligibleProblem = async (
  nonEligibleProblem: ICreateNonEligibleProblem,
): Promise<ICreateNonEligibleProblem> => {
  try {
    const { data } = await httpClient.post('/api/v1/non-eligible-problems', nonEligibleProblem);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const searchNonEligibleProblem = async (
  nonEligibleProblem: ICreateNonEligibleProblem,
): Promise<INonEligibleProblem | null> => {
  try {
    const { orderTestCode, accessionNumber, problemType, requisitionId } = nonEligibleProblem;
    const { data } = await httpClient.get(
      `/api/v1/non-eligible-problems/requisition/${requisitionId}/accession/${accessionNumber}/problemType/${problemType}/order-test-code/${orderTestCode}`,
    );
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateNonEligibleProblem = async (
  nonEligibleProblem: ICreateNonEligibleProblem,
  id: number,
): Promise<ICreateNonEligibleProblem> => {
  try {
    const { data } = await httpClient.put(`/api/v1/non-eligible-problems/${id}`, nonEligibleProblem);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const generateImmediatePdf = async (pdf: ICreateImmediatePdf): Promise<RightFax[] | null> => {
  try {
    const { data } = await httpClient.post(`/api/v1/alerts/pdf/immediate`, pdf);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const generateSummaryPdf = async (pdf: ICreateSummaryPdf): Promise<boolean> => {
  try {
    const { data } = await httpClient.post(`/api/v1/alerts/pdf/summary`, pdf);
    return data.status === 'success';
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const generateHCVPdf = async (pdf: ICreateSummaryPdf): Promise<boolean> => {
  try {
    const { data } = await httpClient.post('/api/v1/alerts/pdf/hcv', pdf);
    return data.status === 'success';
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const generatePlPdf = async (pdf: ICreatePlPdf): Promise<boolean> => {
  try {
    const { data } = await httpClient.post('/api/v1/problems/pdf', pdf);
    return data.status === 'success';
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const logException = async (data: IApplicationException): Promise<void> => {
  try {
    await httpClient.post(`/api/v1/exceptions`, data);
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchAllLockedFacilities = async (): Promise<ILockedFacilityDTO[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/locked-facilities');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const removeLockedFacilityById = async (id: number): Promise<{ status: 'deleted' }> => {
  try {
    const { data } = await httpClient.delete(`/api/v1/locked-facilities/${id}`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchAllLockedProblems = async (): Promise<ILockedProblemsDTO[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/locked-problems');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const batchRemoveLockedProblems = async (problemIds: number[]): Promise<{ status: 'deleted' }> => {
  try {
    const { data } = await httpClient.post(`/api/v1/locked-problems/batch-delete`, { ids: problemIds });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const fetchCSOperatingHours = async (date?: string): Promise<IOperatingHoursDTO> => {
  try {
    const { data } = await httpClient.get('/api/v1/operating-hours/date', {
      params: { date },
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const generateCancellationReport = async (payload: PdfCancellationReportData): Promise<Record<string, any>> => {
  try {
    const { data } = await httpClient.post('/api/v1/cancellation-reports/pdf', payload);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getHubDataImportParamByType = async (
  type: HubDataImportParamsEnum,
): Promise<IHubDataImportParamDTO | null> => {
  try {
    const { data } = await httpClient.get(`/api/v1/hub-data-import-params/types/${type}`);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const patchHubDataImportParamLastUpdatedDate = async (
  hubDataImportParams: Omit<IHubDataImportParamDTO, 'id'>,
): Promise<IHubDataImportParamDTO> => {
  try {
    const type = hubDataImportParams.importDataType;
    const { data } = await httpClient.patch(
      `/api/v1/hub-data-import-params/types/${type}/last-updated-date`,
      hubDataImportParams,
    );
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const queryPhysicians = async (): Promise<IPhysicianDTO[]> => {
  try {
    const { data } = await httpClient.get('/api/v1/physicians/unsynced');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updatePhysician = async (id: number, payload: Omit<IPhysicianDTO, 'id'>): Promise<IPhysicianDTO> => {
  try {
    const { data } = await httpClient.put(`/api/v1/physicians/${id}`, payload);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

const arrayToQueryString = (key: string, payload: string[]): string => {
  let params = '';

  payload.forEach((item: string, index: number) => {
    params += `${key}=${item}`;

    if (index !== payload.length - 1) {
      params += '&';
    }
  });

  return params;
};

export const listCallLogsByStatus = async (payload: InContactCallStatusEnum[]): Promise<IIncontactCallLogDTO[]> => {
  try {
    let params = '';

    payload.forEach((callStatus: InContactCallStatusEnum, index: number) => {
      params += `callStatus=${callStatus}`;

      if (index !== payload.length - 1) {
        params += '&';
      }
    });

    const { data } = await httpClient.get('/api/v1/facilities/calls?' + params);

    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getInContactDetails = async (contactId: number): Promise<any> => {
  try {
    const { data } = await httpClient.get(`/api/v1/facilities/calls/${contactId}`);

    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateCallLog = async (payload: any): Promise<any> => {
  try {
    const { data } = await httpClient.post('/api/v1/facilities/updateCall', payload);

    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const belongsToCorporations = async (hlabNum: string, corporations: string[]): Promise<any> => {
  try {
    const params = arrayToQueryString('corporateAcronyms', corporations);
    const { data } = await httpClient.get(`/api/v1/facilities/${hlabNum}/belongs-to-corporations?` + params);

    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};
