import { maskEmail, maskPhoneNumber } from './recipient-mask.js';

describe('recipient masking', () => {
  it('should_mask_cameroonian_numbers_as_in_the_spec', () => {
    expect(maskPhoneNumber('+237690123456')).toBe('+237 6** *** 456');
    expect(maskPhoneNumber('+33612345678')).toBe('********678');
  });

  it('should_mask_emails', () => {
    expect(maskEmail('marie.ngo@example.com')).toBe('m***@example.com');
    expect(maskEmail('invalid')).toBe('***');
  });
});
