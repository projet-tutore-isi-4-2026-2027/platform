import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InboxMessageOrmEntity } from '../persistence/entities/inbox-message.orm-entity.js';

@Injectable()
export class InboxService {
  constructor(
    @InjectRepository(InboxMessageOrmEntity)
    private readonly repository: Repository<InboxMessageOrmEntity>,
  ) {}

  async isProcessed(eventId: string): Promise<boolean> {
    const message = await this.repository.findOneBy({ eventId });
    return message !== null && message.processedAt !== null;
  }

  async markProcessed(eventId: string, eventType: string): Promise<void> {
    const now = new Date();
    await this.repository.upsert(
      {
        eventId,
        eventType,
        receivedAt: now,
        processedAt: now,
      },
      ['eventId'],
    );
  }
}
