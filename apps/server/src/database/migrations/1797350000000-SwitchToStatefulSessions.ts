import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SwitchToStatefulSessions1797350000000 implements MigrationInterface {
  name = 'SwitchToStatefulSessions1797350000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3bf308fa93da3966f9e76fcfba4"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_refresh_tokens_session_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_refresh_tokens_token_hash"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_refresh_tokens_active_session"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);

    // Terminate pre-existing JWT sessions cleanly without touching users, departments, or verification codes.
    await queryRunner.query(`DELETE FROM "sessions"`);

    await queryRunner.query(
      `ALTER TABLE "sessions" ADD "token_hash" character varying(64) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD "last_activity_at" TIMESTAMP WITH TIME ZONE NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_sessions_token_hash" ON "sessions" ("token_hash")`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "chk_sessions_token_hash_not_blank" CHECK (btrim("token_hash") <> '')`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "chk_sessions_last_activity_not_before_created" CHECK ("last_activity_at" >= "created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "chk_sessions_last_activity_not_before_created"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "chk_sessions_token_hash_not_blank"`,
    );
    await queryRunner.query(`DROP INDEX "public"."uq_sessions_token_hash"`);
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP COLUMN "last_activity_at"`,
    );
    await queryRunner.query(`ALTER TABLE "sessions" DROP COLUMN "token_hash"`);
    await queryRunner.query(`DELETE FROM "sessions"`);

    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "session_id" uuid NOT NULL, "token_hash" character varying(128) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "used_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "chk_refresh_tokens_token_hash_not_blank" CHECK (btrim("token_hash") <> ''), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_refresh_tokens_active_session" ON "refresh_tokens" ("session_id") WHERE "used_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_refresh_tokens_token_hash" ON "refresh_tokens" ("token_hash")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_refresh_tokens_session_id" ON "refresh_tokens" ("session_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3bf308fa93da3966f9e76fcfba4" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
