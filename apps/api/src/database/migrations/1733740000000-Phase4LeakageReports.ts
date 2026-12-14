import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase4LeakageReports1733740000000 implements MigrationInterface {
  name = 'Phase4LeakageReports1733740000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "leakage_reports" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "period_days" int NOT NULL DEFAULT 30,
        "summary" text NOT NULL,
        "metrics_json" jsonb NOT NULL,
        "findings_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "provider" varchar(32) NOT NULL DEFAULT 'deterministic-local',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_leakage_reports_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_leakage_reports_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_leakage_reports_user_id" ON "leakage_reports" ("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "leakage_reports"`);
  }
}
