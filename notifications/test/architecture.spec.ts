import { cruise, type ICruiseResult } from 'dependency-cruiser';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ruleSet = require('../.dependency-cruiser.cjs');

describe('architecture (dependency-cruiser)', () => {
  it('should_respect_the_layer_rules_of_the_light_model', async () => {
    const result = await cruise(['src'], {
      ...ruleSet.options,
      ruleSet,
      validate: true,
    });
    const output = result.output as ICruiseResult;
    const violations = output.summary.violations.map(
      (v) => `${v.rule.name}: ${v.from} -> ${v.to}`,
    );
    expect(violations).toEqual([]);
    expect(output.modules.length).toBeGreaterThan(10);
  }, 30_000);
});
