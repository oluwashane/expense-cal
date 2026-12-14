import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase9AutomationRules1733840000000 implements MigrationInterface {
  name = 'Phase9AutomationRules1733840000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "automation_rules" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "name" character varying(140) NOT NULL,
        "trigger_type" character varying(32) NOT NULL,
        "action_type" character varying(32) NOT NULL,
        "config_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "is_active" boolean NOT NULL DEFAULT true,
        "last_triggered_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_automation_rules_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_automation_rules_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_automation_rules_user_active"
      ON "automation_rules" ("user_id", "is_active")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_automation_rules_user_active"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "automation_rules"`);
  }
}
