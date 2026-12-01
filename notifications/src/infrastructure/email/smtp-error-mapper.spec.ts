import { PermanentDeliveryError } from '../../application/errors/permanent-delivery.error.js';
import { TemporaryDeliveryError } from '../../application/errors/temporary-delivery.error.js';
import { toDeliveryError } from './smtp-error-mapper.js';

describe('toDeliveryError (SMTP)', () => {
  it('should_treat_5xx_replies_as_permanent', () => {
    const error = toDeliveryError({ responseCode: 550 });
    expect(error).toBeInstanceOf(PermanentDeliveryError);
    expect(error.reason).toBe('SMTP_550');
  });

  it('should_retry_4xx_replies_network_errors_and_bad_credentials', () => {
    expect(toDeliveryError({ responseCode: 421 })).toBeInstanceOf(
      TemporaryDeliveryError,
    );
    expect(toDeliveryError({ code: 'ECONNREFUSED' })).toBeInstanceOf(
      TemporaryDeliveryError,
    );
    expect(toDeliveryError({ responseCode: 535 })).toBeInstanceOf(
      TemporaryDeliveryError,
    );
  });

  it('should_keep_errors_already_classified', () => {
    const error = new PermanentDeliveryError('RECIPIENT_REJECTED');
    expect(toDeliveryError(error)).toBe(error);
  });
});
