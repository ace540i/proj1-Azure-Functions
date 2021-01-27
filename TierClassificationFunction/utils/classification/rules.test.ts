import { IClassificationRule } from '../../types';
import { formatClassificationRuleForEngine } from './rules';

describe('Tier Classification Utils - Rules', () => {
  describe('Method: formatClassificationRuleForEngine()', () => {
    it('should throw an exception if given objet does not contain ruleJson property', () => {
      // given
      const dbRule = {
        id: 123,
      } as IClassificationRule;

      // when, then
      expect(() => {
        formatClassificationRuleForEngine(dbRule);
      }).toThrowError(`Invalid JSON for rule: 123`);
    });

    it('should throw an exception if ruleJson object does not contain `conditions`', () => {
      // given
      const dbRule = {
        id: 123,
        ruleJson: JSON.stringify({}),
      } as IClassificationRule;

      // when, then
      expect(() => {
        formatClassificationRuleForEngine(dbRule);
      }).toThrowError(`Invalid JSON for rule: 123`);
    });

    it('should throw an exception if tier is < 1', () => {
      // given
      const dbRule = {
        id: 123,
        ruleJson: JSON.stringify({
          conditions: {},
        }),
        tier: 0,
      } as IClassificationRule;

      // when, then
      expect(() => {
        formatClassificationRuleForEngine(dbRule);
      }).toThrowError(`Invalid Tier for rule: 123`);
    });

    it('should throw an exception if tier is > 4', () => {
      // given
      const dbRule = {
        id: 123,
        ruleJson: JSON.stringify({
          conditions: {},
        }),
        tier: 5,
      } as IClassificationRule;

      // when, then
      expect(() => {
        formatClassificationRuleForEngine(dbRule);
      }).toThrowError(`Invalid Tier for rule: 123`);
    });

    it('should return object with proper conditions and event type', () => {
      // given
      const dbRule = {
        id: 123,
        ruleJson: JSON.stringify({
          conditions: {
            any: [
              {
                fact: 'textualNumericResult',
                operator: 'lessThan',
                value: '3.0',
              },
            ],
          },
        }),
        tier: 2,
      } as IClassificationRule;

      // when
      const output = formatClassificationRuleForEngine(dbRule);

      // then
      expect(output).toEqual({
        name: 'rule-id-123',
        conditions: {
          any: [
            {
              fact: 'textualNumericResult',
              operator: 'lessThan',
              value: '3.0',
            },
          ],
        },
        event: {
          type: 'classify_tier2',
        },
      });
    });
  });
});
