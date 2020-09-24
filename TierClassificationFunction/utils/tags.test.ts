import { IFacilityDetails } from '../../types/IFacilityDetails';
import { ResultDataDTO } from '../../types';
import { computeTags } from './tags';

describe('Tier Classification / Utils / Tags', () => {
  describe('method: computeTags()', () => {
    it('should return empty array by default', () => {
      // given

      const facility = {} as IFacilityDetails;
      const groupedResult = [] as ResultDataDTO[];

      // when
      const output = computeTags(facility, groupedResult);

      // then
      expect(output).toEqual([]);
    });

    it('should return array containing External if condition matches', () => {
      // given

      const facility = {
        intExtStudy: 'E',
      } as IFacilityDetails;
      const groupedResult = [] as ResultDataDTO[];

      // when
      const output = computeTags(facility, groupedResult);

      // then
      expect(output).toEqual(['External']);
    });

    it('should return array containing CustomPagingNotes if condition matches', () => {
      // given

      const facility = {
        intExtStudy: 'E',
        customPagingNotes: true,
      } as IFacilityDetails;
      const groupedResult = [] as ResultDataDTO[];

      // when
      const output = computeTags(facility, groupedResult);

      // then
      expect(output).toEqual(['External', 'CustomPagingNotes']);
    });

    it('should return array containing Staff if condition matches', () => {
      // given

      const facility = {} as IFacilityDetails;
      const groupedResult = [
        {
          patientType: 'SF',
        },
      ] as ResultDataDTO[];

      // when
      const output = computeTags(facility, groupedResult);

      // then
      expect(output).toEqual(['Staff']);
    });

    it('should return array containing Custom if condition matches', () => {
      // given

      const facility = {} as IFacilityDetails;
      const groupedResult = [
        {
          resultComments: 'Lorem ipsum dolor sit amet.\nCustom Alert.',
        },
      ] as ResultDataDTO[];

      // when
      const output = computeTags(facility, groupedResult);

      // then
      expect(output).toEqual(['Custom']);
    });
  });
});
