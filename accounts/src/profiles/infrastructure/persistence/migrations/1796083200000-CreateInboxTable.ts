import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInboxTable1796083200000 implements MigrationInterface {
  name = 'CreateInboxTable1796083200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "accounts_profiles"."inbox" (
        "event_id"     uuid PRIMARY KEY,
        "event_type"   varchar(150) NOT NULL,
        "received_at"  timestamptz  NOT NULL,
        "processed_at" timestamptz
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "accounts_profiles"."inbox"`);
  }
}