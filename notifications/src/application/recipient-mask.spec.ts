import { maskEmail, maskPhoneNumber } from './recipient-mask.js';
import { toLocale } from './notification.js';

describe('recipient masking and locale', () => {
  it('should_mask_cameroonian_numbers_as_in_the_spec', () => {
    expect(maskPhoneNumber('+237690123456')).toBe('+237 6** *** 456');
    expect(maskPhoneNumber('+33612345678')).toBe('********678');
  });

  it('should_mask_emails', () => {
    expect(maskEmail('marie.ngo@example.com')).toBe('m***@example.com');
    expect(maskEmail('invalid')).toBe('***');
  });

  it('should_fall_back_to_fr_for_unknown_locales', () => {
    expect(toLocale('en')).toBe('en');
    expect(toLocale('EN-us')).toBe('en');
    expect(toLocale('de')).toBe('fr');
    expect(toLocale(null)).toBe('fr');
  });
});
