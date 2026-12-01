import { Injectable, Logger } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import type { SendOutcome } from '../../application/common/send-outcome.js';
import { parseEnvelope } from './contracts/event-envelope.js';
import { toCommand } from './identity-event.mapper.js';

/** Received bytes -> command sent on the CommandBus. Knows nothing about RabbitMQ (ack, queues, retries). */
@Injectable()
export class IdentityEventsDispatcher {
  private readonly logger = new Logger(IdentityEventsDispatcher.name);

  constructor(private readonly commandBus: CommandBus) {}

  /** @throws InvalidMessageError, TemplateNotFoundError, TemporaryDeliveryError */
  async dispatch(
    content: Buffer,
    attempt: number,
  ): Promise<SendOutcome | 'IGNORED'> {
    const envelope = parseEnvelope(content);
    const command = toCommand(envelope, attempt);
    if (!command) {
      this.logger.warn(`Unexpected event type ${envelope.eventType}: ignored`);
      return 'IGNORED';
    }
    this.logger.debug(
      `event=${envelope.eventId} correlationId=${envelope.correlationId ?? '-'} ${envelope.eventType}`,
    );
    return this.commandBus.execute(command);
  }
}
