import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase5AiMemory1733760000000 implements MigrationInterface {
  name = 'Phase5AiMemory1733760000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "ai_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "role" varchar(16) NOT NULL,
        "content" text NOT NULL,
        "provider" varchar(32) NULL,
        "citations_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "planned_actions_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "receipts_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_messages_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ai_messages_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_ai_messages_user_id" ON "ai_messages" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_ai_messages_user_created" ON "ai_messages" ("user_id", "created_at")`);

    await queryRunner.query(`
      CREATE TABLE "ai_memories" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "category" varchar(32) NOT NULL DEFAULT 'FACT',
        "fact" text NOT NULL,
        "confidence" double precision NOT NULL DEFAULT 0.9,
        "source_message_id" uuid NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_memories_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ai_memories_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_ai_memories_user_id" ON "ai_memories" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_ai_memories_user_active" ON "ai_memories" ("user_id", "is_active")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "ai_memories"`);
    await queryRunner.query(`DROP TABLE "ai_messages"`);
  }
}
