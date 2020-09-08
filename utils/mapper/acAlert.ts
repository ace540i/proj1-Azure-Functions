import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { LocationValues, StatusValues } from '../../types';

export const mappingACAlert: MapperObject = {
  setId: 'setid',
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNo',
  orderTestCode: 'compoundTestCode',
  orderTestName: 'testName',
  orderMethod: 'orderMethod',
  accessionStatus: (data: Record<string, any>): number => parseInt(data.accessionStatus, 10),
  requisitionStatus: (data: Record<string, any>): number => parseInt(data.requisitionStatus, 10),
  hlabFacilityNumber: 'receivingFacility1',
  hlabFacilityAccountNumber: 'receivingFacility2',
  labLocation: (data: Record<string, any>): number => enumValueToIndex(LocationValues, data.eastWestFlag),
  resultComments: 'resultComments',
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  physicianNPI: 'npi',
  physicianName: 'orderingPhysicianName',
  specimenSource: 'specimenSource',
  resultStatus: (data: Record<string, any>): number => enumValueToIndex(StatusValues, data.resultStatus),
};
