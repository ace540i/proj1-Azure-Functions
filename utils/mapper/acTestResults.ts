import moment from 'moment';
import { MapperObject } from '.';
import { enumValueToIndex } from '../enumArray';
import { ResultTypeValues, AbnormalFlagValues, StatusValues } from '../../types';

export const mappingACTestResults: MapperObject = {
  performingLabId: 'performingLabId',
  resultTestCode: 'testCode',
  resultTestName: 'resultName',
  resultStatus: (data: Record<string, any>): number => enumValueToIndex(StatusValues, data.resultStatus),
  result: 'textualNumericResult',
  resultType: (data: Record<string, any>): number => enumValueToIndex(ResultTypeValues, data.valueType),
  resultComments: 'resultComments',
  units: 'units',
  referenceRange: 'referenceRange',
  abnormalFlag: (data: Record<string, any>): number => enumValueToIndex(AbnormalFlagValues, data.abnormalFlag),
  reportNotes: (data: Record<string, any>): string => (data.reportNotes ? data.reportNotes : ''),
  specimenReceivedDateTime: 'specimenReceiveDateTime',
  collectionDateTime: (data: Record<string, any>): number => parseInt(data.collectionDateTime, 10),
  releaseDateTime: (data: Record<string, any>): string =>
    moment.unix(data.releaseDateTime).format('YYYY-MM-DD HH:mm:ss'),
  lastUpdateTime: 'lastUpdateTime',
  messageReceivedDateTime: 'messageDateTime',
  timeCreated: 'creationTime',
};
