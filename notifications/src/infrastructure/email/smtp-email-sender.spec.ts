import {
  PermanentDeliveryError,
  TemporaryDeliveryError,
} from '../../application/ports/delivery-errors.js';
import { SmtpEmailSender } from './smtp-email-sender.js';

describe('SmtpEmailSender.classify', () => {
  it('should_treat_5xx_replies_as_permanent', () => {
    const error = SmtpEmailSender.classify({ responseCode: 550 });
    expect(error).toBeInstanceOf(PermanentDeliveryError);
    expect((error as PermanentDeliveryError).reason).toBe('SMTP_550');
  });

  it('should_retry_4xx_network_errors_and_bad_credentials', () => {
    expect(SmtpEmailSender.classify({ responseCode: 421 })).toBeInstanceOf(
      TemporaryDeliveryError,
    );
    expect(SmtpEmailSender.classify({ code: 'ECONNREFUSED' })).toBeInstanceOf(
      TemporaryDeliveryError,
    );
    expect(SmtpEmailSender.classify({ responseCode: 535 })).toBeInstanceOf(
      TemporaryDeliveryError,
    );
  });
});
