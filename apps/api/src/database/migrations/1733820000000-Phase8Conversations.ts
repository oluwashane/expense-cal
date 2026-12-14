import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase8Conversations1733820000000 implements MigrationInterface {
  name = 'Phase8Conversations1733820000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "ai_conversations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "title" varchar(160) NOT NULL DEFAULT 'New Conversation',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ai_conversations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ai_conversations_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_ai_conversations_user_id" ON "ai_conversations" ("user_id")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ai_conversations_user_updated" ON "ai_conversations" ("user_id", "updated_at" DESC)`,
    );

    await queryRunner.query(`ALTER TABLE "ai_messages" ADD COLUMN "conversation_id" uuid NULL`);
    await queryRunner.query(
      `ALTER TABLE "ai_messages" ADD CONSTRAINT "FK_ai_messages_conversation" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_ai_messages_conversation_id" ON "ai_messages" ("conversation_id")`);

    // Backfill existing messages into one initial conversation per user
    await queryRunner.query(`
      INSERT INTO "ai_conversations" ("user_id", "title")
      SELECT DISTINCT "user_id", 'Previous Conversation'
      FROM "ai_messages"
      WHERE "conversation_id" IS NULL
    `);
    await queryRunner.query(`
      UPDATE "ai_messages" m
      SET "conversation_id" = c."id"
      FROM "ai_conversations" c
      WHERE m."user_id" = c."user_id" AND m."conversation_id" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_ai_messages_conversation_id"`);
    await queryRunner.query(`ALTER TABLE "ai_messages" DROP CONSTRAINT "FK_ai_messages_conversation"`);
    await queryRunner.query(`ALTER TABLE "ai_messages" DROP COLUMN "conversation_id"`);
    await queryRunner.query(`DROP TABLE "ai_conversations"`);
  }
}
