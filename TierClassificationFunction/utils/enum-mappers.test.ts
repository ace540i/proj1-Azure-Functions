import { getFacilityTypeValue, getPatientTypeValue } from './enum-mappers';

describe('TierClassification Utils - Enum Mappers', () => {
  describe('Method: getFacilityTypeValue()', () => {
    it('should return 0 for Internal Facility', () => {
      // given
      const intExtStudy = 'I';

      // when
      const output = getFacilityTypeValue(intExtStudy);

      // then
      expect(output).toBe(0);
    });

    it('should return 1 for External Facility', () => {
      // given
      const intExtStudy = 'E';

      // when
      const output = getFacilityTypeValue(intExtStudy);

      // then
      expect(output).toBe(1);
    });

    it('should return 2 for Study Facility', () => {
      // given
      const intExtStudy = 'S';

      // when
      const output = getFacilityTypeValue(intExtStudy);

      // then
      expect(output).toBe(2);
    });

    it('should throw an exception if facility type does not exist', () => {
      // given
      const intExtStudy = 'InvalidString';

      // when
      const callable = () => {
        getFacilityTypeValue(intExtStudy);
      };

      // then
      expect(callable).toThrowError('Invalid facility type: InvalidString');
    });
  });

  describe('Method: getPatientTypeValue()', () => {
    const mapping = {
      AC: 1,
      AL: 2,
      ES: 3,
      EM: 4,
      EN: 5,
      CO: 6,
      CK: 7,
      SF: 8,
      NE: 9,
      ST: 10,
      PO: 11,
    };

    for (const key in mapping) {
      it(`should return ${mapping[key]} for ${key}`, () => {
        // when
        const output = getPatientTypeValue(key);

        // then
        expect(output).toBe(mapping[key]);
      });
    }

    it('should return 0 if value not set', () => {
      // given
      const patientType = null;

      // when
      const output = getPatientTypeValue(patientType);

      // then
      expect(output).toBe(0);
    });

    it('should throw an exception if patient type does not exist', () => {
      // given
      const patientType = 'INVALID';

      // when
      const callable = () => {
        getPatientTypeValue(patientType);
      };

      // then
      expect(callable).toThrowError('Invalid patient type: INVALID');
    });
  });
});
