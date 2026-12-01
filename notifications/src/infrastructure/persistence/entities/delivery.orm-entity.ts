import { Column, Entity, PrimaryColumn } from 'typeorm';

/** notifications.deliveries: history of the sends. Never the code, the link nor the text. */
@Entity({ name: 'deliveries', schema: 'notifications' })
export class DeliveryOrmEntity {
  @PrimaryColumn({ type: 'uuid', default: () => 'uuidv7()', insert: false })
  id: string;

  @Column({ name: 'event_id', type: 'uuid', unique: true })
  eventId: string;

  @Column({ type: 'varchar', length: 5 })
  channel: string;

  @Column({ type: 'varchar', length: 60 })
  template: string;

  @Column({ type: 'varchar', length: 5 })
  locale: string;

  @Column({ name: 'recipient_masked', type: 'varchar', length: 254 })
  recipientMasked: string;

  @Column({ type: 'varchar', length: 10 })
  status: string;

  @Column({ name: 'attempt_count', type: 'integer', default: 0 })
  attemptCount: number;

  @Column({
    name: 'provider_message_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  providerMessageId: string | null;

  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError: string | null;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt: Date | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
