import { ResultDataDTO } from '../../types';

export interface CanceledTestMessage {
  type: 'covid' | 'non-covid';
  resultData: ResultDataDTO[];
}
