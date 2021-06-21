import { ResultDataDTO } from '../../types';
import { PartitionKeyCB } from '../types';

export const tierClassificationPartitionKeyCB: PartitionKeyCB = (data: ResultDataDTO) => {
  const partitionIndex = parseInt(data.hlabNumber[data.hlabNumber.length - 1], 10) || 0;
  return `tier-classification-shard-0${partitionIndex}`;
};
