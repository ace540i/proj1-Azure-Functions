import moment from 'moment';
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
  lastUpdateTime: (data: Record<string, any>): string =>
    moment.utc(data.lastUpdateTime).format('YYYY-MM-DD HH:mm:ss Z'),
  timeCreated: (data: Record<string, any>): string => moment.utc(data.creationTime).format('YYYY-MM-DD HH:mm:ss Z'),
};
