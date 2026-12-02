import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'inbox', schema: 'accounts_profiles' })
export class InboxMessageOrmEntity {
  @PrimaryColumn({ name: 'event_id', type: 'uuid' })
  eventId: string;

  @Column({ name: 'event_type', type: 'varchar', length: 150 })
  eventType: string;

  @Column({ name: 'received_at', type: 'timestamptz' })
  receivedAt: Date;

  @Column({ name: 'processed_at', type: 'timestamptz', nullable: true })
  processedAt: Date | null;
}
