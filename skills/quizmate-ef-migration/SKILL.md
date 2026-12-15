---
name: quizmate-ef-migration
description: Design or implement QuizMate PostgreSQL schema changes, EF Core mappings, constraints, data backfills and migration snapshots for existing or new entities.
---

# Evolve persisted data

Read `kb/architecture/persistence.md`, `kb/patterns/ef-migration.md` and the owning area. Use `python3 -B tools/kb.py show QuizReview` with the relevant entity. Inspect its current configuration, latest migration, model snapshot and callers that translate database errors.

1. Identify the invariant and the rows already present. For a unique rule define scope, normalization, null and soft-deletion behavior. Check for collisions before adding the index. Never silently pick a winning historical row.
2. Keep the domain, configuration, repository filters and contracts coherent. Follow the neighboring table's explicit key, index and constraint names, PostgreSQL length limits, FK delete behavior and enum storage. Check whether an index also serves the actual filter and sort.
3. Preserve history on rename or type changes. For populated required columns plan an additive step, deterministic backfill and enforcement. Account for seeded rows and old writers during rollout. Explain irreversible loss before any destructive step.
4. When implementation includes a migration, follow the command in the pattern card. EF generation can trigger a build, so respect project build authorization. Review Up, Down, designer and ApplicationDbContextModelSnapshot together. Reject unrelated churn. Keep the current baseline intact.
5. Specify both a fresh install and upgrade from representative prior rows. For example, check duplicate review inserts race to one winner and a mapped conflict. An empty database alone cannot verify the backfill. Report any migration or upgrade check still pending.

Use disposable local data for authorized execution. Generating a migration does not authorize applying it to a shared environment.
