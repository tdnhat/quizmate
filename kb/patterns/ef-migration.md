---
kind: pattern
name: ef-migration
applies_to: [all]
exemplar: [backend/QuizMate.Infrastructure/Data/Configurations/Quizzes/QuizReviewConfiguration.cs, backend/QuizMate.Infrastructure/Migrations/20261209041657_AddQuizReviews.cs]
architecture: architecture/persistence.md
related: [patterns/entity-and-repository, patterns/transaction-boundary, patterns/integration-test]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Adding or modifying PostgreSQL tables, columns, indexes, check constraints, foreign keys, enum values, or seed data.

## Exemplar

`QuizReviewConfiguration` and `20261209041657_AddQuizReviews`: explicit snake_case PostgreSQL names, `EnumCheckConstraint.In<T>`, `ux_` unique index, and explicit `OnDelete` rules.

## Steps

1. Configure mappings in `backend/QuizMate.Infrastructure/Data/Configurations/<Area>/<Entity>Configuration.cs` using snake_case names: `pk_<table>`, `fk_<table>_<ref>_<col>`, `ux_<table>_<cols>`, `ix_<table>_<cols>`, and `ck_<table>_<col>`.
2. Set `OnDelete(DeleteBehavior.*)` explicitly on every foreign key (`Cascade` only for owned aggregate children; `Restrict`/`NoAction` for shared or history-preserving references).
3. Store enums with `.HasConversion<string>()` and a `ck_` constraint via `EnumCheckConstraint.In<TEnum>(...)`.
4. Verify the target connection string points to a local/test database, then generate the migration:
   `dotnet ef migrations add <VerbWhat> --project backend/QuizMate.Infrastructure --startup-project backend/QuizMate.Infrastructure`.
5. Inspect the generated migration, `.Designer.cs`, and `ApplicationDbContextModelSnapshot.cs`. If adding non-nullable columns to existing or seeded tables (`Category`), include `defaultValue`, `migrationBuilder.Sql(...)` backfill, `HasData(...)` updates, and a complete `Down(...)`.

## Checks

- `./skills/quizmate-backend-change/scripts/check-conventions.sh`
- `QuizMate.IntegrationTests` runs full `MigrateAsync()` against Testcontainers PostgreSQL (when tests are requested).

## Gotchas

- Never use `.HasDefaultValue(...)` on CLR-defaulted properties when `HasData(...)` is present unless needed, to avoid EF sentinel warnings.
- PostgreSQL truncates identifier names at 63 bytes; keep `ux_` names short or match the truncated name if referenced in `UnitOfWorkBase`.
- Never run `dotnet ef database update` against a shared/production database.

## Related

`patterns/entity-and-repository`, `patterns/transaction-boundary`, `skills/quizmate-ef-migration/SKILL.md`.
