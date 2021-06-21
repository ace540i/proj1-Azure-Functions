import { ResultDataDTO } from '../../types';
import { tierClassificationPartitionKeyCB } from './partition-key';

/**
 * Obtained these hlabNumbers by running the following query in dev:
 * `select distinct(HLABFacilityNumber) from ACAlerts`
 */
const hlabNumbers = [
  'A100443',
  'A100515',
  'A101451',
  'A101683',
  'A101717',
  'A101789',
  'A101937',
  'A102048',
  'A102257',
  'A102313',
  'A102419',
  'A102424',
  'A102428',
  'A103321',
  'A106172',
  'A107598',
  'A107601',
  'A107607',
  'A109658',
  'A112078',
  'A112081',
  'A112354',
  'A113830',
  'A114230',
  'A114231',
  'A114232',
  'A114233',
  'A114865',
  'A114882',
  'A114883',
  'A114884',
  'A114885',
  'A114886',
  'A114989',
  'A115022',
  'A116747',
  'A116768',
  'A117547',
  'A117812',
  'A117817',
  'A119208',
  'A119253',
  'A119427',
  'A119826',
  'A120028',
  'B121718',
  'B121719',
  'B121720',
  'B121721',
  'B121722',
  'B121723',
  'B121724',
  'B121737',
  'B121739',
  'B121740',
  'B121760',
  'B121763',
];

describe('tierClassificationPartitionKeyCB', () => {
  it('should split all hlabs in 10 different shards', () => {
    const expectedRepartition = {
      'tier-classification-shard-00': 5,
      'tier-classification-shard-01': 6,
      'tier-classification-shard-02': 6,
      'tier-classification-shard-03': 8,
      'tier-classification-shard-04': 4,
      'tier-classification-shard-05': 3,
      'tier-classification-shard-06': 2,
      'tier-classification-shard-07': 9,
      'tier-classification-shard-08': 9,
      'tier-classification-shard-09': 5,
    };
    const shardsRepartition = hlabNumbers
      .map((hlabNumber) => ({ hlabNumber } as ResultDataDTO))
      .reduce((acc, data) => {
        const shardName = tierClassificationPartitionKeyCB(data);
        acc[shardName] = (acc[shardName] || 0) + 1;
        return acc;
      }, {});

    expect(shardsRepartition).toEqual(expect.objectContaining(expectedRepartition));
  });
});
