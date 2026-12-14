import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase6FinanceBrain1733780000000 implements MigrationInterface {
  name = 'Phase6FinanceBrain1733780000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "brain_profiles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "baseline_daily_burn_minor" bigint NOT NULL DEFAULT 0,
        "average_inflow_minor" bigint NOT NULL DEFAULT 0,
        "post_gig_spike_pct" double precision NOT NULL DEFAULT 0,
        "cash_reconcile_hours" int NOT NULL DEFAULT 72,
        "signals_accepted" int NOT NULL DEFAULT 0,
        "signals_dismissed" int NOT NULL DEFAULT 0,
        "last_synthesized_at" timestamptz NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_brain_profiles_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_brain_profiles_user" UNIQUE ("user_id"),
        CONSTRAINT "FK_brain_profiles_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "brain_signals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "signal_type" varchar(32) NOT NULL,
        "severity" varchar(16) NOT NULL DEFAULT 'INFO',
        "title" varchar(200) NOT NULL,
        "explanation" text NOT NULL,
        "evidence_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "suggested_actions_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "critic_verified" boolean NOT NULL DEFAULT true,
        "status" varchar(16) NOT NULL DEFAULT 'ACTIVE',
        "dedupe_key" varchar(128) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "resolved_at" timestamptz NULL,
        CONSTRAINT "PK_brain_signals_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_brain_signals_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_brain_signals_user_id" ON "brain_signals" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_brain_signals_user_status" ON "brain_signals" ("user_id", "status")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "brain_signals"`);
    await queryRunner.query(`DROP TABLE "brain_profiles"`);
  }
}
