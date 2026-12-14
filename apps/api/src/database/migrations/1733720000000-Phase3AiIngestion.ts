import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase3AiIngestion1733720000000 implements MigrationInterface {
  name = 'Phase3AiIngestion1733720000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "ingestion_drafts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "channel" varchar(32) NOT NULL,
        "status" varchar(24) NOT NULL DEFAULT 'PENDING_REVIEW',
        "raw_input" text NOT NULL,
        "provider" varchar(32) NOT NULL,
        "confidence" double precision NOT NULL DEFAULT 0.85,
        "fingerprint" varchar(64) NOT NULL,
        "proposed_flows" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "posted_transaction_ids" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ingestion_drafts_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ingestion_drafts_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_ingestion_drafts_user_id" ON "ingestion_drafts" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_ingestion_drafts_user_status" ON "ingestion_drafts" ("user_id", "status")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "ingestion_drafts"`);
  }
}
