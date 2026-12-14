import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthModel1797258420228 implements MigrationInterface {
  name = 'CreateAuthModel1797258420228';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TABLE "departments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "address" character varying(255), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "chk_departments_name_not_blank" CHECK (btrim("name") <> ''), CONSTRAINT "PK_839517a681a86bb84cbcc6a1e9d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_role_enum" AS ENUM('ADMIN', 'SUPERVISOR', 'MEMBER')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_status_enum" AS ENUM('PENDING', 'ACTIVE', 'REJECTED', 'BLOCKED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "department_id" uuid NOT NULL, "email" character varying(320) NOT NULL, "password_hash" text NOT NULL, "role" "public"."user_role_enum" NOT NULL DEFAULT 'MEMBER', "status" "public"."user_status_enum" NOT NULL DEFAULT 'PENDING', "email_verified_at" TIMESTAMP WITH TIME ZONE, "approved_at" TIMESTAMP WITH TIME ZONE, "approved_by_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "chk_users_approved_by_consistency" CHECK ("approved_by_id" IS NULL OR ("approved_by_id" <> "id" AND "approved_at" IS NOT NULL)), CONSTRAINT "chk_users_active_requires_verification_and_approval" CHECK ("status" <> 'ACTIVE' OR ("email_verified_at" IS NOT NULL AND "approved_at" IS NOT NULL)), CONSTRAINT "chk_users_password_hash_not_blank" CHECK (btrim("password_hash") <> ''), CONSTRAINT "chk_users_email_normalized" CHECK ("email" = lower(btrim("email")) AND "email" !~ '[[:space:]]' AND length("email") > 0), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_users_approved_by_id" ON "users"  ("approved_by_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_users_department_status" ON "users"  ("department_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_users_department_id" ON "users"  ("department_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_users_email" ON "users"  ("email") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "chk_sessions_expires_after_created" CHECK ("expires_at" > "created_at"), CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sessions_expires_at" ON "sessions"  ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_sessions_user_id" ON "sessions"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "session_id" uuid NOT NULL, "token_hash" character varying(128) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "used_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "chk_refresh_tokens_token_hash_not_blank" CHECK (btrim("token_hash") <> ''), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_refresh_tokens_active_session" ON "refresh_tokens"  ("session_id") WHERE "used_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_refresh_tokens_token_hash" ON "refresh_tokens"  ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_refresh_tokens_session_id" ON "refresh_tokens"  ("session_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."verification_code_purpose_enum" AS ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET')`,
    );
    await queryRunner.query(
      `CREATE TABLE "verification_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "purpose" "public"."verification_code_purpose_enum" NOT NULL, "code_hash" character varying(128) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "attempts" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "chk_verification_codes_expires_after_created" CHECK ("expires_at" > "created_at"), CONSTRAINT "chk_verification_codes_attempts_non_negative" CHECK ("attempts" >= 0), CONSTRAINT "chk_verification_codes_code_hash_not_blank" CHECK (btrim("code_hash") <> ''), CONSTRAINT "PK_18741b6b8bf1680dbf5057421d7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_verification_codes_active_user_purpose" ON "verification_codes"  ("user_id", "purpose") WHERE "used_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_verification_codes_expires_at" ON "verification_codes"  ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_verification_codes_user_purpose" ON "verification_codes"  ("user_id", "purpose") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_0921d1972cf861d568f5271cd85" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_4e589ae9e8fde5a605d1064dfe9" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3bf308fa93da3966f9e76fcfba4" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "verification_codes" ADD CONSTRAINT "FK_0a53c41a810420ee446082ce6c6" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "verification_codes" DROP CONSTRAINT "FK_0a53c41a810420ee446082ce6c6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3bf308fa93da3966f9e76fcfba4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_4e589ae9e8fde5a605d1064dfe9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_0921d1972cf861d568f5271cd85"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_verification_codes_user_purpose"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_verification_codes_expires_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_verification_codes_active_user_purpose"`,
    );
    await queryRunner.query(`DROP TABLE "verification_codes"`);
    await queryRunner.query(
      `DROP TYPE "public"."verification_code_purpose_enum"`,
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
    await queryRunner.query(`DROP INDEX "public"."idx_sessions_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."idx_sessions_expires_at"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP INDEX "public"."uq_users_email"`);
    await queryRunner.query(`DROP INDEX "public"."idx_users_department_id"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_users_department_status"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_users_approved_by_id"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."user_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."user_role_enum"`);
    await queryRunner.query(`DROP TABLE "departments"`);
  }
}
