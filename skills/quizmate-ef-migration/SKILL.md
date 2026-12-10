---
name: quizmate-ef-migration
description: Author, review, or verify QuizMate domain entities, EF Core IEntityTypeConfiguration mappings, PostgreSQL indexes/constraints, seed data, and EF migrations in QuizMate.Domain and QuizMate.Infrastructure.
---

# QuizMate EF Core & PostgreSQL migration

Use this skill whenever adding or changing entities, relationships, indexes, check constraints, seed data, or EF migrations.

1. **Choose the entity base class & proxy contract:**
   - Inherit `Entity` (ID only), `AuditEntity` (`CreatedAt` only), or `FullAuditEntity` (`CreatedAt` + `UpdatedAt` stamped by `AuditSaveChangesInterceptor`).
   - Keep entities unsealed with a `protected` parameterless constructor, `private` property setters, `virtual` navigation properties (`protected set`), and **no** `[Table]` attributes.
2. **Configure mappings in `IEntityTypeConfiguration<T>`:**
   - Place configurations under `QuizMate.Infrastructure/Data/Configurations/<Area>/<Entity>Configuration.cs`.
   - Follow PostgreSQL naming (`kb/architecture/coding-conventions.md` and `kb/patterns/ef-migration.md`): `pk_<table>`, `fk_<table>_<ref>_<col>`, `ux_<table>_<cols>` (business uniqueness mapped to `409 Conflict` by `UnitOfWorkBase`), `ix_<table>_<cols>` (lookups), and `ck_<table>_<col>`.
   - Specify `OnDelete(DeleteBehavior.*)` explicitly on every foreign key: prefer `Restrict` for shared/taxonomy references to prevent destructive cascades, and `Cascade` only for owned aggregate children.
   - Store enums as strings via `.HasConversion<string>()` with a matching `ck_` constraint built from `EnumCheckConstraint.In<T>(...)`.
   - Avoid calling `.HasDefaultValue(...)` on CLR-defaulted properties when `HasData(...)` is present unless required, to avoid EF Core sentinel warnings.
3. **Author migrations & sync the model snapshot cleanly:**
   - Add incrementally to existing migrations in `QuizMate.Infrastructure/Migrations/` (`<yyyyMMddHHmmss>_<VerbWhat>.cs` + `.Designer.cs` + `ApplicationDbContextModelSnapshot.cs`).
   - Verify `<Migration>.Designer.cs` includes `using Microsoft.EntityFrameworkCore.Migrations;`, `[Migration("<id>")]`, and `BuildTargetModel` identical to `ApplicationDbContextModelSnapshot.BuildModel`.
   - When adding non-nullable columns to seeded entities (e.g., `Category`), update every `HasData(...)` block in both the configuration class and the snapshot.
   - When adding a non-nullable status or lifecycle column to an existing table, provide explicit `defaultValue` and a deterministic `migrationBuilder.Sql(...)` backfill in `Up(...)`, plus a complete `Down(...)` rollback.
4. **Verify safety & schema integrity:**
   - Check the target database connection before applying migrations manually; inspect startup and CI migration bundle impact.
   - Run `./skills/quizmate-backend-change/scripts/check-conventions.sh` to verify static entity and migration rules.
   - When tests are explicitly requested, run `QuizMate.ArchitectureTests` (checks proxy/entity layout) and `QuizMate.IntegrationTests` (executes full `MigrateAsync()` against PostgreSQL).
