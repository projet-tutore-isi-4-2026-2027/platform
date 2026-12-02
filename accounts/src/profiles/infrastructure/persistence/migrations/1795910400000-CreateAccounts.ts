import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAccounts1795910400000 implements MigrationInterface {
  name = 'CreateAccounts1795910400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Pour la recherche sans accents de l'étape 6 (l'index sera créé à ce moment-là).
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS unaccent`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

    await queryRunner.query(`
      CREATE TABLE accounts_profiles.accounts (
        id                  uuid PRIMARY KEY,
        first_name          varchar(50),
        last_name           varchar(50),
        locale              varchar(5)  NOT NULL DEFAULT 'fr',
        photo_object_key    varchar(255),
        photo_updated_at    timestamptz,
        role                varchar(10) NOT NULL,
        status              varchar(25) NOT NULL,
        identity_synced_at  timestamptz NOT NULL,
        anonymized_at       timestamptz,
        created_at          timestamptz NOT NULL DEFAULT now(),
        updated_at          timestamptz NOT NULL DEFAULT now(),
        version             integer     NOT NULL DEFAULT 1,
        CONSTRAINT accounts_role_check
          CHECK (role IN ('DRIVER', 'ADMIN')),
        CONSTRAINT accounts_status_check
          CHECK (status IN ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'PENDING_DELETION', 'DELETED')),
        CONSTRAINT accounts_locale_check
          CHECK (locale IN ('fr', 'en'))
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE accounts_profiles.accounts`);
  }
}