import { TemplateNotFoundError } from '../../../application/errors/template-not-found.error.js';
import { InvalidMessageError } from '../contracts/invalid-message.error.js';
import { DEAD_LETTER_QUEUE, RETRY_QUEUES } from './identity-events.topology.js';

export interface FailureDecision {
  /** Queue where the message is copied before being acknowledged. */
  readonly queue: string;
  readonly headers: Record<string, string | number>;
  readonly retry: boolean;
}

/**
 * What to do with a message whose processing failed (auth spec 8, architecture 19.11):
 * - invalid message or missing template: .dlq at once, never retried;
 * - other error: next delay queue (5 s, 30 s, 2 min), then .dlq.
 * @param retries number of retries already done (header x-attempt)
 */
export function decideOnFailure(
  error: Error,
  retries: number,
): FailureDecision {
  const reason = error.message.slice(0, 500);
  if (
    error instanceof InvalidMessageError ||
    error instanceof TemplateNotFoundError
  ) {
    return {
      queue: DEAD_LETTER_QUEUE,
      headers: { 'x-error': reason },
      retry: false,
    };
  }
  if (retries >= RETRY_QUEUES.length) {
    return {
      queue: DEAD_LETTER_QUEUE,
      headers: { 'x-error': reason, 'x-attempt': retries },
      retry: false,
    };
  }
  return {
    queue: RETRY_QUEUES[retries].name,
    headers: { 'x-attempt': retries + 1, 'x-last-error': reason },
    retry: true,
  };
}
