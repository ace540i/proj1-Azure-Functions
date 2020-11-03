import moment from 'moment';
import { getCurrentTime, getDay, getToday } from './utils';

describe('TierClassification - CallBackTime - utils', () => {
  describe('Method: getDay()', () => {
    it('should return the current day', () => {
      const today = new Date().getDay();
      const daylist = ['Sunday', 'Monday', 'Tuesday', 'Wednesday ', 'Thursday', 'Friday', 'Saturday'];
      const output = getDay();
      expect(output).toBe(daylist[today]);
    });
  });

  describe('Method: getToday()', () => {
    it('should return the number for the day (0 to 6)', () => {
      const output = getToday();
      expect(output).toBe(new Date().getDay());
    });
  });

  describe('Method: getCurrentTime()', () => {
    it('should return the current datetime formated like YYYY-MM-DD HH:mm:ss', () => {
      const output = getCurrentTime();
      expect(output).toBe(moment().utc().format('YYYY-MM-DD HH:mm:ss'));
    });
  });
});
