import { parseRules } from './parse-rules';
import jsonRules from './testing-data/loading-rules-example.json';
import { ILoadingRule } from '../types';

describe('Method: parseRules()', () => {
  describe('Cancelled tests', () => {
    it('should return result as soon as a rule passes, and ignore other rules', async () => {
      // Given
      const rrResultItem = {
        textualNumericResult: 'CANCELED',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('cancel');
    });
  });

  describe('Ignored facilities', () => {
    it('should return `ignore` if result belongs to an ignored facility ', async () => {
      // Given
      const rrResultItem = {
        textualNumericResult: '',
        receivingFacility1: 'A100200',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });
  });

  describe('Ignored status', () => {
    it('should return `ignore` if result status is in ignore list', async () => {
      // Given
      const rrResultItem = {
        textualNumericResult: 'Pending',
        receivingFacility1: 'X123456',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });
  });

  describe('Ignored test codes', () => {
    it('should return `ignore` if test code is in ignore list', async () => {
      // Given
      const rrResultItem = {
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '108J',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });
  });

  describe('Combination of test codes and result name', () => {
    it('should return `ignore` if test code and result name as in ignore list', async () => {
      // Given
      const rrResultItem = {
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '710',
        resultName: 'Bacteria',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });
  });

  describe('Non-micro tests', () => {
    it('should return `load` test is not micro', async () => {
      // Given
      const rrResultItem = {
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '110',
        resultName: 'MCH',
        orderMethod: 'HEMA',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('load');
    });
  });

  describe('Micro tests', () => {
    it('should return `load` if result name contains specific keywords', async () => {
      // Given
      const rrResultItem = {
        orderMethod: 'MICRO',
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '110',
        resultName: 'Isolate',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('load');
    });

    it('should return `ignore` for specific combination of testcodes and resultname', async () => {
      // Given
      const rrResultItem = {
        orderMethod: 'MICRO',
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '745M',
        resultName: 'Any Result',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });

    it('should return `ignore` for specific combination of testcodes and resultname', async () => {
      // Given
      const rrResultItem = {
        orderMethod: 'MICRO',
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '770',
        resultName: 'Any Result',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });

    it('should return `ignore` if no rule were previously applied', async () => {
      // Given
      const rrResultItem = {
        orderMethod: 'MICRO',
        textualNumericResult: '',
        receivingFacility1: 'X123456',
        testCode: '750',
        resultName: 'Any Result',
      };

      // When
      const action = await parseRules(jsonRules as ILoadingRule[], rrResultItem);

      // Then
      expect(action).toBe('ignore');
    });
  });
});
