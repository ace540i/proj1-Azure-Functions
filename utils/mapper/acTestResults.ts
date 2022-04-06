import moment from 'moment-timezone';
import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { ResultTypeValues, AbnormalFlagValues, ResultStatusValues } from '../../types';

export const mappingACTestResults: MapperObject = {
  performingLabId: 'performingLab',
  resultTestCode: 'resultTestCode',
  resultTestName: 'resultTestName',
  resultStatus: (data: Record<string, any>): number => enumValueToIndex(ResultStatusValues, data.resultStatus),
  result: 'textualResultFull',
  resultType: (data: Record<string, any>): number => enumValueToIndex(ResultTypeValues, data.valueType),
  resultComments: 'resultComment',
  units: 'unitOfMeasure',
  referenceRange: 'referenceRange',
  abnormalFlag: (data: Record<string, any>): number => enumValueToIndex(AbnormalFlagValues, data.abnormalFlag),
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  orderControlReason: 'orderControlReason',
  lastUpdateTime: (data: Record<string, any>): string => moment.utc(data.lastUpdatedDate).toISOString(),
  timeCreated: (data: Record<string, any>): string => moment.utc(data.createdDate).toISOString(),
  specimenReceivedDateTime: (data: Record<string, any>): string =>
    moment.utc(data.specimenReceivedDateTime).toISOString(),
  collectionDateTime: (data: Record<string, any>): string => moment.utc(data.collectionDateTime).toISOString(),
  releaseDateTime: (data: Record<string, any>): string => moment.utc(data.releaseDateTime).toISOString(),
};
