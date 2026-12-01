import { Injectable, Logger } from '@nestjs/common';
import { DeliveryRepository } from '../ports/delivery-repository.port.js';
import type { DeliveryRecord, DeliveryStatus } from './delivery-record.js';

/** Stores the end of a send in the history and writes one log line (recipient masked, never the content). */
@Injectable()
export class DeliveryJournal {
  private readonly logger = new Logger(DeliveryJournal.name);

  constructor(private readonly deliveries: DeliveryRepository) {}

  async record(record: DeliveryRecord): Promise<DeliveryStatus> {
    await this.deliveries.save(record);
    const line = `event=${record.eventId} ${record.template} ${record.channel} to ${record.recipientMasked}: ${record.status}`;
    if (record.status === 'SENT') this.logger.log(line);
    else
      this.logger.warn(
        record.lastError ? `${line} (${record.lastError})` : line,
      );
    return record.status;
  }
}
