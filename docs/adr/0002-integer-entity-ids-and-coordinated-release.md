# ADR 0002 — Migrate entity IDs and release API and React together

Date: 2026-12-09

Status: Accepted. Production cutover pending.

## Context

QuizMate stored entity and Identity keys as strings. Existing users, credentials, roles and related data must survive the move to generated integer keys.

## Decision

Use PostgreSQL identity integers for single-column entity keys and ASP.NET Core Identity keys. In the existing EF migration history, map legacy strings to integers, backfill references, rebuild constraints and advance sequences in one transaction. Keep Identity composite keys and preserve slugs, join codes, connection IDs and storage provider keys as strings.

Expose numeric entity IDs to REST, SignalR and React. Send decimal user IDs in JWTs and require sign-in again at cutover. Coordinate the API and React release with the EF migrations bundle, a PostgreSQL backup and a write pause.

## Consequences

Legacy GUID links expire. Users can reopen data from lists and history, and slug and join-code links continue to work. If smoke checks fail before writes resume, restore the backup and redeploy both previous versions. After writes resume, fix forward to preserve new data. The [refactor plan](../backend-refactor-plan.md#phase-4-migrate-entity-ids-to-auto-incrementing-integers) records the synthetic-data rehearsal and remaining production steps.
