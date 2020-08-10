import { Result } from 'oracledb';
import sampleMetaData from '../utils/testing-data/results-metadata';
import sampleDataSet from '../utils/testing-data/results-dataset';
import { mapResults } from './oracle';

describe('Oracle Service', () => {
  describe('Method: mapResult', () => {
    it('should return array of objects, with camelcase keys', () => {
      // given

      const queryResult: Result<unknown> = {
        metaData: sampleMetaData,
        rows: sampleDataSet,
      } as Result<unknown>;

      // when
      const output = mapResults(queryResult);

      // then
      expect(Array.isArray(output)).toBe(true);
      expect(output.length).toBe(sampleDataSet.length);
      expect(Object.keys(output[0])).toEqual([
        'rn',
        'setid',
        'requisitionId',
        'patientId',
        'accessionNo',
        'compoundTestCode',
        'testCode',
        'testName',
        'resultName',
      ]);

      expect(output[0]).toEqual({
        rn: 1,
        setid: 1,
        requisitionId: 'REQ-001',
        patientId: 'PAT-001',
        accessionNo: 'ACC-001',
        compoundTestCode: '779',
        testCode: '779R',
        testName: 'Culture, Blood',
        resultName: 'Culture, Anaerobic',
      });
    });
  });
});
