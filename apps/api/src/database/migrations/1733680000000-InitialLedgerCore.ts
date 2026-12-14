import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialLedgerCore1733680000000 implements MigrationInterface {
  name = 'InitialLedgerCore1733680000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" varchar(255) NOT NULL,
        "full_name" varchar(160) NOT NULL,
        "password_hash" text NOT NULL,
        "base_currency" varchar(3) NOT NULL DEFAULT 'NGN',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" varchar(64) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "revoked_at" timestamptz NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_refresh_tokens_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_refresh_tokens_token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "FK_refresh_tokens_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_refresh_tokens_user_id" ON "refresh_tokens" ("user_id")`);

    await queryRunner.query(`
      CREATE TABLE "accounts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "name" varchar(120) NOT NULL,
        "type" varchar(32) NOT NULL,
        "normal_balance" varchar(10) NOT NULL,
        "currency" varchar(3) NOT NULL,
        "life_bucket" varchar(32) NULL,
        "is_system" boolean NOT NULL DEFAULT false,
        "is_archived" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_accounts_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_accounts_user_name" UNIQUE ("user_id", "name"),
        CONSTRAINT "FK_accounts_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_accounts_user_id" ON "accounts" ("user_id")`);

    await queryRunner.query(`
      CREATE TABLE "fx_rate_snapshots" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "from_currency" varchar(3) NOT NULL,
        "to_currency" varchar(3) NOT NULL,
        "rate_scaled" bigint NOT NULL CHECK ("rate_scaled" > 0),
        "effective_at" timestamptz NOT NULL,
        "source" varchar(64) NOT NULL DEFAULT 'MANUAL',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_fx_rate_snapshots_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_fx_rate_snapshots_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_fx_user_pair_effective" ON "fx_rate_snapshots" ("user_id", "from_currency", "to_currency", "effective_at" DESC)`,
    );

    await queryRunner.query(`
      CREATE TABLE "ledger_transactions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "occurred_at" timestamptz NOT NULL,
        "description" varchar(280) NOT NULL,
        "merchant_normalized" varchar(160) NULL,
        "status" varchar(24) NOT NULL DEFAULT 'POSTED',
        "provenance" varchar(32) NOT NULL DEFAULT 'MANUAL',
        "idempotency_key" varchar(128) NULL,
        "reversed_transaction_id" uuid NULL,
        "metadata" jsonb NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ledger_transactions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ledger_transactions_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_ledger_tx_user_occurred" ON "ledger_transactions" ("user_id", "occurred_at" DESC)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ledger_tx_user_idempotency" ON "ledger_transactions" ("user_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "ledger_entries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "transaction_id" uuid NOT NULL,
        "account_id" uuid NOT NULL,
        "direction" varchar(10) NOT NULL CHECK ("direction" IN ('DEBIT', 'CREDIT')),
        "amount_minor" bigint NOT NULL CHECK ("amount_minor" > 0),
        "currency" varchar(3) NOT NULL,
        "base_amount_minor" bigint NOT NULL CHECK ("base_amount_minor" > 0),
        "base_currency" varchar(3) NOT NULL,
        "fx_rate_scaled" bigint NOT NULL DEFAULT 1000000 CHECK ("fx_rate_scaled" > 0),
        "life_bucket" varchar(32) NULL,
        "memo" varchar(240) NULL,
        CONSTRAINT "PK_ledger_entries_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ledger_entries_tx" FOREIGN KEY ("transaction_id") REFERENCES "ledger_transactions"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ledger_entries_account" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_ledger_entries_tx" ON "ledger_entries" ("transaction_id")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ledger_entries_account_dir" ON "ledger_entries" ("account_id", "direction")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "ledger_entries"`);
    await queryRunner.query(`DROP TABLE "ledger_transactions"`);
    await queryRunner.query(`DROP TABLE "fx_rate_snapshots"`);
    await queryRunner.query(`DROP TABLE "accounts"`);
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
