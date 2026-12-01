import { TemplateNotFoundError } from '../../../application/errors/template-not-found.error.js';
import { TemporaryDeliveryError } from '../../../application/errors/temporary-delivery.error.js';
import { InvalidMessageError } from '../contracts/invalid-message.error.js';
import { decideOnFailure } from './failure-policy.js';

describe('decideOnFailure', () => {
  it('should_send_invalid_messages_and_missing_templates_straight_to_the_dlq', () => {
    expect(decideOnFailure(new InvalidMessageError('bad'), 0)).toMatchObject({
      queue: 'notifications.identity-events.dlq',
      retry: false,
    });
    expect(decideOnFailure(new TemplateNotFoundError('x'), 0).retry).toBe(
      false,
    );
  });

  it('should_retry_after_5s_30s_and_2min_then_give_up', () => {
    const error = new TemporaryDeliveryError('TIMEOUT');
    expect(decideOnFailure(error, 0)).toMatchObject({
      queue: 'notifications.identity-events.retry.5s',
      retry: true,
    });
    expect(decideOnFailure(error, 1).queue).toBe(
      'notifications.identity-events.retry.30s',
    );
    expect(decideOnFailure(error, 2).queue).toBe(
      'notifications.identity-events.retry.2m',
    );
    expect(decideOnFailure(error, 3)).toMatchObject({
      queue: 'notifications.identity-events.dlq',
      retry: false,
    });
  });

  it('should_count_the_attempts_in_the_headers', () => {
    expect(decideOnFailure(new Error('boom'), 1).headers).toMatchObject({
      'x-attempt': 2,
      'x-last-error': 'boom',
    });
  });
});
