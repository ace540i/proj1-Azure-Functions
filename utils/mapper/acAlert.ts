import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { LocationValues } from '../../types';

export const mappingACAlert: MapperObject = {
  setId: 'setid',
  requisitionId: 'requisitionId',
  accessionNumber: 'accessionNo',
  orderTestCode: 'compoundTestCode',
  orderTestName: 'testName',
  orderMethod: 'orderMethod',
  accessionStatus: 'accessionStatus',
  hlabFacilityNumber: 'receivingFacility1',
  hlabFacilityAccountNumber: 'receivingFacility2',
  labLocation: (data: Record<string, any>): number => enumValueToIndex(LocationValues, data.eastWestFlag),
  resultComments: 'resultComments',
  reportNotes: 'reportNotes',
  physicianNPI: 'npi',
  physicianName: 'orderingPhysicianName',
  specimenSource: 'specimenSource',
};
