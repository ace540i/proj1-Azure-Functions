import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { ResultTypeValues, AbnormalFlagValues, ResultStatusValues } from '../../types';

export const mappingACTestResults: MapperObject = {
  performingLabId: 'performingLabId',
  resultTestCode: 'testCode',
  resultTestName: 'resultName',
  resultStatus: (data: Record<string, any>): number => enumValueToIndex(ResultStatusValues, data.resultStatus),
  result: 'textualNumericResult',
  resultType: (data: Record<string, any>): number => enumValueToIndex(ResultTypeValues, data.valueType),
  resultComments: 'resultComments',
  units: 'units',
  referenceRange: 'referenceRange',
  abnormalFlag: (data: Record<string, any>): number => enumValueToIndex(AbnormalFlagValues, data.abnormalFlag),
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  orderControlReason: 'orderControlReason',
};
