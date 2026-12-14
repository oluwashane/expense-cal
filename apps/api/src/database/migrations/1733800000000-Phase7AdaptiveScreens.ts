import { MigrationInterface, QueryRunner } from 'typeorm';

export class Phase7AdaptiveScreens1733800000000 implements MigrationInterface {
  name = 'Phase7AdaptiveScreens1733800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "workspace_widgets" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "widget_type" varchar(32) NOT NULL,
        "title" varchar(120) NOT NULL,
        "col_span" int NOT NULL DEFAULT 1,
        "position" int NOT NULL DEFAULT 0,
        "config_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_workspace_widgets_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_workspace_widgets_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_workspace_widgets_user_id" ON "workspace_widgets" ("user_id")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_workspace_widgets_user_active_pos" ON "workspace_widgets" ("user_id", "is_active", "position")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "workspace_widgets"`);
  }
}
