import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAccountSearchIndex1795996800000 implements MigrationInterface {
  name = 'AddAccountSearchIndex1795996800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enveloppe « immuable » de unaccent : nécessaire pour pouvoir l'utiliser dans un index
    await queryRunner.query(`
      CREATE FUNCTION "accounts_profiles"."immutable_unaccent"(text)
      RETURNS text
      LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
      AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$
    `);

    // Index de recherche partielle, sans accents ni majuscules, sur « prénom nom »
    await queryRunner.query(`
      CREATE INDEX "idx_accounts_search" ON "accounts_profiles"."accounts"
      USING gin (
        "accounts_profiles"."immutable_unaccent"(
          lower(coalesce("first_name", '') || ' ' || coalesce("last_name", ''))
        ) public.gin_trgm_ops
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "accounts_profiles"."idx_accounts_search"`);
    await queryRunner.query(`DROP FUNCTION "accounts_profiles"."immutable_unaccent"(text)`);
  }
}