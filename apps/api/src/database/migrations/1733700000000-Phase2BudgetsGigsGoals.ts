import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase2BudgetsGigsGoals1733700000000 implements MigrationInterface {
  name = 'Phase2BudgetsGigsGoals1733700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "budgets" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "name" varchar(120) NOT NULL,
        "life_bucket" varchar(32) NULL,
        "account_id" uuid NULL,
        "period" varchar(16) NOT NULL DEFAULT 'MONTHLY',
        "limit_minor" bigint NOT NULL CHECK ("limit_minor" > 0),
        "currency" varchar(3) NOT NULL,
        "rollover_enabled" boolean NOT NULL DEFAULT false,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_budgets_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_budgets_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_budgets_account" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_budgets_user_id" ON "budgets" ("user_id")`);

    await queryRunner.query(`
      CREATE TABLE "gigs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "client_name" varchar(160) NOT NULL,
        "project_name" varchar(200) NOT NULL,
        "expected_amount_minor" bigint NOT NULL CHECK ("expected_amount_minor" > 0),
        "received_amount_minor" bigint NOT NULL DEFAULT 0 CHECK ("received_amount_minor" >= 0),
        "currency" varchar(3) NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'INVOICED',
        "due_date" timestamptz NULL,
        "paid_at" timestamptz NULL,
        "split_rules" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_gigs_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_gigs_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_gigs_user_id" ON "gigs" ("user_id")`);

    await queryRunner.query(`
      CREATE TABLE "goals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "name" varchar(140) NOT NULL,
        "account_id" uuid NOT NULL,
        "target_amount_minor" bigint NOT NULL CHECK ("target_amount_minor" > 0),
        "currency" varchar(3) NOT NULL,
        "target_date" timestamptz NULL,
        "priority" varchar(16) NOT NULL DEFAULT 'HIGH',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_goals_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_goals_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_goals_account" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_goals_user_id" ON "goals" ("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "goals"`);
    await queryRunner.query(`DROP TABLE "gigs"`);
    await queryRunner.query(`DROP TABLE "budgets"`);
  }
}
