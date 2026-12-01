import type { DeliveryRecord } from '../../src/application/delivery/delivery-record.js';
import { DeliveryRepository } from '../../src/application/ports/delivery-repository.port.js';

export class InMemoryDeliveryRepository extends DeliveryRepository {
  readonly records: DeliveryRecord[] = [];

  async isProcessed(eventId: string): Promise<boolean> {
    return this.records.some((record) => record.eventId === eventId);
  }

  async save(record: DeliveryRecord): Promise<void> {
    this.records.push(record);
  }
}
