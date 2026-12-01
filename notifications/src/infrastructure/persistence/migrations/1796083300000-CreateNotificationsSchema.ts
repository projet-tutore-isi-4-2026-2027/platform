import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Schema notifications: inbox (common structure) and deliveries (auth spec 8.2). PostgreSQL 18 (uuidv7). */
export class CreateNotificationsSchema1796083300000 implements MigrationInterface {
  name = 'CreateNotificationsSchema1796083300000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS notifications`);
    await queryRunner.query(`
      CREATE TABLE notifications.inbox (
        event_id      uuid PRIMARY KEY,
        event_type    varchar(150) NOT NULL,
        received_at   timestamptz  NOT NULL,
        processed_at  timestamptz
      )`);
    await queryRunner.query(`
      CREATE TABLE notifications.deliveries (
        id                   uuid PRIMARY KEY DEFAULT uuidv7(),
        event_id             uuid         NOT NULL UNIQUE,
        channel              varchar(5)   NOT NULL CHECK (channel IN ('SMS', 'EMAIL')),
        template             varchar(60)  NOT NULL,
        locale               varchar(5)   NOT NULL,
        recipient_masked     varchar(254) NOT NULL,
        status               varchar(10)  NOT NULL CHECK (status IN ('SENT', 'FAILED', 'EXPIRED')),
        attempt_count        integer      NOT NULL DEFAULT 0,
        provider_message_id  varchar(255),
        last_error           text,
        sent_at              timestamptz,
        created_at           timestamptz  NOT NULL
      )`);
    await queryRunner.query(
      `CREATE INDEX idx_deliveries_created_at ON notifications.deliveries (created_at)`,
    );
  }

  // Migrations go forward only (architecture 19.9): no down migration.
  async down(): Promise<void> {
    throw new Error('Forward-only migration');
  }
}
