import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase10SafeToSpendObligations1733860000000 implements MigrationInterface {
  name = 'Phase10SafeToSpendObligations1733860000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "recurring_obligations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "name" character varying(140) NOT NULL,
        "amount_minor" bigint NOT NULL,
        "currency" character varying(3) NOT NULL,
        "cadence" character varying(16) NOT NULL DEFAULT 'MONTHLY',
        "next_due_date" TIMESTAMP WITH TIME ZONE NOT NULL,
        "life_bucket" character varying(32) NOT NULL DEFAULT 'FIXED_OBLIGATION',
        "expense_account_id" uuid,
        "funding_account_id" uuid,
        "status" character varying(16) NOT NULL DEFAULT 'ACTIVE',
        "last_paid_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_recurring_obligations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_recurring_obligations_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_recurring_obligations_user_status"
      ON "recurring_obligations" ("user_id", "status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_recurring_obligations_user_status"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "recurring_obligations"`);
  }
}
