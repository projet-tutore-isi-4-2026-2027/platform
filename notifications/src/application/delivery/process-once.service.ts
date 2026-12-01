import { Injectable, Logger } from '@nestjs/common';
import type { SendOutcome } from '../common/send-outcome.js';
import { DeliveryRepository } from '../ports/delivery-repository.port.js';
import { EventLock } from '../ports/event-lock.port.js';

/**
 * "Same eventId twice: ignored" (auth spec 8). The check and the send run under a lock on the eventId,
 * so two copies of a message received at the same time are processed one after the other.
 */
@Injectable()
export class ProcessOnceService {
  private readonly logger = new Logger(ProcessOnceService.name);

  constructor(
    private readonly lock: EventLock,
    private readonly deliveries: DeliveryRepository,
  ) {}

  run(eventId: string, send: () => Promise<SendOutcome>): Promise<SendOutcome> {
    return this.lock.runExclusively(eventId, async () => {
      if (await this.deliveries.isProcessed(eventId)) {
        this.logger.log(`event=${eventId} already processed: ignored`);
        return 'DUPLICATE';
      }
      return send();
    });
  }
}
