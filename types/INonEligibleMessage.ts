import { ResultDataDTO } from './ResultDataDTO';

export interface INonEligibleMessage {
  reason: string;
  resultData: ResultDataDTO[];
}
