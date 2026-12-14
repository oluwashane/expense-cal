---
name: migration-discipline
description: Create, review, or apply PostgreSQL TypeORM database migrations, schema changes, backfills, or seed updates in apps/api/src/database.
---

# Migration Discipline (`apps/api`)

Protect database integrity across local, staging, and production deployments. Schema changes must be explicit, reviewable, and verified against actual TypeORM entities.

## Non-Negotiables

- Keep `synchronize: false` across runtime and CLI configurations (`apps/api/src/database/data-source.ts`).
- Every new or altered `@Entity()` column, index, enum, or foreign-key relation requires a committed migration in `apps/api/src/database/migrations/`.
- **Writing a migration file on disk does not update the running database.** Apply migrations (`npm run db:migrate`) before testing runtime endpoints or background workers that query the new columns.
- Treat already-merged migrations as immutable. Ship a new follow-up migration rather than editing historical migration files.
- Never run destructive resets against shared or production databases.

## Commands

```bash
npm run db:generate -- apps/api/src/database/migrations/<MigrationName>
npm run db:migrate
npm run db:revert
npm run seed
```

## Schema Change Checklist

1. **Entity ↔ SQL parity:** Column names (`snake_case` vs property names), types, nullability, defaults, unique constraints, and `ON DELETE` rules in the migration match the `@Entity()` decorators exactly.
2. **Existing row survival:** Adding a `NOT NULL` column to a populated table includes either a safe `DEFAULT` or an explicit multi-step backfill (`ADD COLUMN NULL` → `UPDATE` backfill → `SET NOT NULL`).
3. **Down migration:** `down(queryRunner)` reverses `up(queryRunner)` cleanly in reverse dependency order (drop FKs/indexes before columns/tables), or documents irreversible data transforms.
4. **Blast-radius sweep:** Update affected repositories, `SELECT` projections, DTOs, seed scripts (`apps/api/src/database/seed.ts`), and background jobs.
