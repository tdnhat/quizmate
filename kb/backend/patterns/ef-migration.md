---
kind: pattern
name: ef-migration
applies_to: [all]
exemplar: [backend/QuizMate.Infrastructure/Data/Configurations/Quizzes/QuizReviewConfiguration.cs, backend/QuizMate.Infrastructure/Migrations/20261210104105_InitialV2.cs]
architecture: backend/architecture/persistence.md
related: [backend/patterns/entity-and-repository, backend/patterns/transaction-boundary, backend/patterns/integration-test]
owner: backend team
status: current
updated: 2026-12-19
---

## When

Adding or modifying PostgreSQL tables, columns, indexes, check constraints, foreign keys, enum values, or seed data.

## Exemplar

`QuizReviewConfiguration` and `20261210104105_InitialV2`: explicit snake_case PostgreSQL names, `ux_` unique index, and explicit `OnDelete` rules.

Read [persistence](../architecture/persistence.md) and the owning area. Use `python3 -B tools/kb.py show QuizReview` with the relevant entity. Inspect the current configuration, latest migration, snapshot and error mapping.

## Steps

Identify existing rows and the invariant. For uniqueness define scope, normalization, nulls and soft deletion. Resolve collisions explicitly without silently choosing a winner. Align domain, repository filters and contracts. Check index coverage for filters and sorting.

1. Configure mappings in `backend/QuizMate.Infrastructure/Data/Configurations/<Area>/<Entity>Configuration.cs` matching adjacent tables and their snake_case names: `pk_<table>`, `fk_<table>_<ref>_<col>`, `ux_<table>_<cols>`, `ix_<table>_<cols>`, and `ck_<table>_<col>`.
2. Set `OnDelete(DeleteBehavior.*)` explicitly on every foreign key (`Cascade` only for owned aggregate children; `Restrict`/`NoAction` for shared or history-preserving references).
3. Store enums with `.HasConversion<string>()` and a `ck_` constraint via `EnumCheckConstraint.In<TEnum>(...)`.
4. Verify the target connection string points to a local/test database, then obtain [build authorization](../../../AGENTS.md) before generation because EF can build the project.
   `dotnet ef migrations add <VerbWhat> --project backend/QuizMate.Infrastructure --startup-project backend/QuizMate.Infrastructure`.
5. Preserve the baseline and data on renames or type changes. Reject unrelated churn. Inspect `Up`, `Down`, `.Designer.cs`, and `ApplicationDbContextModelSnapshot.cs`. If adding non-nullable columns to existing or seeded tables (`Curriculum`), stage addition, deterministic backfill and enforcement for old writers. Include appropriate `defaultValue`, `migrationBuilder.Sql(...)` backfill, `HasData(...)` updates, and a complete `Down(...)`.

Explain irreversible loss before destructive steps. Use disposable local data. Generation grants no permission to migrate a shared database.

## Checks

- Cover fresh install and upgrade from representative prior rows, including seeds. For concurrent duplicate reviews expect one insert and a mapped conflict. Report pending migration and upgrade checks.
- `./.agents/skills/qm-verify/scripts/check-conventions.sh`
- `QuizMate.IntegrationTests` runs full `MigrateAsync()` against Testcontainers PostgreSQL (when tests are requested).

## Gotchas

- Never use `.HasDefaultValue(...)` on CLR-defaulted properties when `HasData(...)` is present unless needed, to avoid EF sentinel warnings.
- PostgreSQL truncates identifier names at 63 bytes; keep `ux_` names short or match the truncated name if referenced in `UnitOfWorkBase`.
- Never run `dotnet ef database update` against a shared/production database.

## Related

[Entity and repository](entity-and-repository.md) · [Transactions](transaction-boundary.md) · [Integration tests](integration-test.md)
