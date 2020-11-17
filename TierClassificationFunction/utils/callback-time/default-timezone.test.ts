import { setDefaultTimeZoneIfEmpty } from './default-timezone';
import { facility } from './set-callback-time-test/alert-facility-test';

describe('TierClassification - CallBackTime - default-timezone', () => {
  describe('Method: setDefaultTimeZoneIfEmpty()', () => {
    describe('Timezone is not empty', () => {
      it('should return the facility timezone', () => {
        facility.timeZone = 'America/Los_Angeles';
        const output = setDefaultTimeZoneIfEmpty(facility);
        expect(output).toBe('America/Los_Angeles');
      });
    });

    describe('Timezone is empty', () => {
      it('should return America/New_York timezone', () => {
        facility.timeZone = '';
        const output = setDefaultTimeZoneIfEmpty(facility);
        expect(output).toBe('America/New_York');
      });
    });

    describe('Timezone is null', () => {
      it('should return America/New_York timezone', () => {
        facility.timeZone = null;
        const output = setDefaultTimeZoneIfEmpty(facility);
        expect(output).toBe('America/New_York');
      });
    });
  });
});
