import { ResultDataDTO } from '../../types';
import { parseReportableCorrections } from './reportable';

describe('HandleCorrectedResult / utils / reportable', () => {
  describe('Method: parseReportableCorrections()', () => {
    it('should return 2 arrays of reportable corrections and other corrections', () => {
      // given

      const groupedResults = [
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370Z',
          resultComments: 'Lorem ipsum dolor sit amet.',
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370Y',
          resultComments: '** PREVIOUSLY REPORTED RESULT OF ...',
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370V',
          resultComments: null,
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370W',
          resultComments: '',
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370X',
          resultComments: 'previously reported result of 1111',
        },
      ] as ResultDataDTO[];

      // when
      const output = parseReportableCorrections(groupedResults);

      // then

      expect(output.reportableCorrections.length).toBe(2);
      expect(output.otherCorrections.length).toBe(3);

      expect(output.reportableCorrections).toEqual([
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370Y',
          resultComments: '** PREVIOUSLY REPORTED RESULT OF ...',
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370X',
          resultComments: 'previously reported result of 1111',
        },
      ]);

      expect(output.otherCorrections).toEqual([
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370Z',
          resultComments: 'Lorem ipsum dolor sit amet.',
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370V',
          resultComments: null,
        },
        {
          requisitionId: 'REQ-111',
          patientId: 'PAT-111',
          compoundTestCode: '370',
          testCode: '370W',
          resultComments: '',
        },
      ]);
    });
  });
});
