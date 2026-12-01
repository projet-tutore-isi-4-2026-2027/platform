import { toLocale } from './locale.js';

describe('toLocale', () => {
  it('should_fall_back_to_fr_for_unknown_or_missing_locales', () => {
    expect(toLocale('en')).toBe('en');
    expect(toLocale('EN-us')).toBe('en');
    expect(toLocale('de')).toBe('fr');
    expect(toLocale(null)).toBe('fr');
  });
});
