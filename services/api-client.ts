import axios from 'axios';
import { trimEnd } from 'lodash';
import {
  IACTestResult,
  IAlertDTO,
  IAlertHistoryItemDTO,
  ICreateAlertDTO,
  ICreateAlertHistoryItemDTO,
  ICreateImmediatePdf,
  ICreateNonEligibleProblem,
  ICreateProblemLogDTO,
  ICreateSummaryPdf,
  IFacilityDetails,
  ILockedFacilityDTO,
  ILockedProblemsDTO,
  IProblemLogDTO,
  IProblemTypeLookup,
  INonEligibleProblem,
  IOperatingHoursDTO,
  ISavedTestResult,
  ProblemStatusEnum,
  ProblemStatusReasonEnum,
  ProblemTypesEnum,
  ICreatePlPdf,
  HubDataImportParamsEnum,
  IPhysicianDTO,
} from '../types';
import { IClassificationRule } from '../TierClassificationFunction/types';
import { ISpecimenCondition } from '../types/ISpecimenCondition';
import { INonEligibleTest } from '../types/INonEligibleTest';
import { IApplicationException } from '../types/IApplicationException';
import { IRightFax, IRightFaxJob, RightFax } from '../types/RightFax';
import { PdfCancellationReportData } from '../GenerateCancellationReport/types';
import { IHubDataImportParamDTO } from '../types';

const baseUrl = trimEnd(process.env.API_BASE_URL, '/');
const rightFaxBaseUrl = trimEnd(process.env.RIGHT_FAX_API_BASE_URL, '/');

const httpClient = axios.create({
  baseURL: baseUrl,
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
    const { data } = await httpClient.get<IFacilityDetails>(`/api/v1/facilities/account/${hlabNum}/${hlabAccountNum}`);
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

export const createAlert = async (alert: ICreateAlertDTO): Promise<IAlertDTO> => {
  try {
    const { data } = await httpClient.post('/api/v1/alerts', alert);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getExistingAlertForResultCode = async (
  alert: Pick<IAlertDTO, 'requisitionId' | 'accessionNumber' | 'patientId' | 'hlabFacilityNumber' | 'orderTestCode'>,
  resultTestCode: string,
): Promise<IAlertDTO | null> => {
  try {
    const { data } = await httpClient.get(
      `/api/v1/alerts/requisition/${alert.requisitionId}/accession/${alert.accessionNumber}/patient/${alert.patientId}/facility/${alert.hlabFacilityNumber}/order-test-code/${alert.orderTestCode}/result-test-code/${resultTestCode}`,
      {
        params: {
          relations: ['historyEntries'],
        },
      },
    );
    return data;
  } catch (e) {
    if (e.response && e.response.status === 404) {
      return null;
    }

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

export const getExistingAlert = async (
  identifiers: Pick<
    IAlertDTO,
    'requisitionId' | 'accessionNumber' | 'patientId' | 'hlabFacilityNumber' | 'orderTestCode'
  >,
): Promise<IAlertDTO | null> => {
  try {
    const { data } = await httpClient.get(
      `/api/v1/alerts/requisition/${identifiers.requisitionId}/accession/${identifiers.accessionNumber}/patient/${identifiers.patientId}/facility/${identifiers.hlabFacilityNumber}/order-test-code/${identifiers.orderTestCode}`,
      {
        params: {
          relations: ['historyEntries'],
        },
      },
    );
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

export const getExistingTestResult = async (
  alertId: number,
  resultTestCode: string,
): Promise<ISavedTestResult | null> => {
  try {
    const { data } = await httpClient.get(`/api/v1/test-results/alert/${alertId}/result-test-code/${resultTestCode}`);
    return data;
  } catch (e) {
    if (e.response && e.response.status === 404) {
      return null;
    }

    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const createTestResult = async (alertId: number, testResult: IACTestResult): Promise<ISavedTestResult> => {
  try {
    const { data } = await httpClient.post('/api/v1/test-results', {
      alertId,
      ...testResult,
    });
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateTestResult = async (id: number, testResult: IACTestResult): Promise<ISavedTestResult> => {
  try {
    const { data } = await httpClient.put(`/api/v1/test-results/${id}`, testResult);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getLastUpdatedTestResult = async (): Promise<ISavedTestResult | null> => {
  try {
    const { data } = await httpClient.get('/api/v1/test-results/last-updated');
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const getLastUpdatedNonEligibleTest = async (): Promise<INonEligibleTest | null> => {
  try {
    const { data } = await httpClient.get('/api/v1/non-eligible-tests/last-updated');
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
    if (e.response && e.response.status === 404) {
      return null;
    }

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

export const createNonEligibleTest = async (nonEligibleTest: INonEligibleTest): Promise<Record<string, unknown>> => {
  try {
    const { data } = await httpClient.post('/api/v1/non-eligible-tests', nonEligibleTest);
    return data;
  } catch (e) {
    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const searchNonEligibleTest = async (nonEligibleTest: INonEligibleTest): Promise<Record<string, unknown>> => {
  try {
    const { data } = await httpClient.get(
      `/api/v1/non-eligible-tests/requisition/${nonEligibleTest.requisitionId}/accession/${nonEligibleTest.accessionNo}/patient/${nonEligibleTest.patientId}/facility/${nonEligibleTest.receivingFacility1}/order-test-code/${nonEligibleTest.compoundTestCode}`,
    );
    return data;
  } catch (e) {
    if (e.response.status === 404) {
      return null;
    }

    throw new Error(`PLAC API Error: ${e.message}`);
  }
};

export const updateNonEligibleTest = async (
  nonEligibleTest: INonEligibleTest,
  id: string,
): Promise<Record<string, unknown>> => {
  try {
    const { data } = await httpClient.put(`/api/v1/non-eligible-tests/${id}`, nonEligibleTest);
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
    if (e.response && e.response.status === 404) {
      return null;
    }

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
    if (e.response.status === 404) {
      return null;
    }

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

export const generateImmediatePdf = async (pdf: ICreateImmediatePdf): Promise<RightFax[]> => {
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
    const { data } = await httpClient.get('/api/v1/operating-hours/date', { params: { date } });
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
  type: HubDataImportParamsEnum,
  payload: {
    lastUpdatedDate: string;
  },
): Promise<IHubDataImportParamDTO> => {
  try {
    const { data } = await httpClient.patch(`/api/v1/hub-data-import-params/types/${type}/last-updated-date`, payload);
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
