---
kind: architecture
title: Architecture decision index
status: as-built
owner: backend team
updated: 2026-12-21
related: [backend/architecture/overview, backend/architecture/persistence, backend/architecture/identity-and-permissions, backend/architecture/jobs-and-realtime]
---

## ADR index (`docs/adr/`)

| ADR | Decision | Status |
|---|---|---|
| [ADR 0001](../../../docs/adr/0001-layered-application-and-cqrs.md) | Layered .NET 8 backend + CQRS | Accepted |
| [ADR 0002](../../../docs/adr/0002-integer-entity-ids-and-coordinated-release.md) | Integer entity IDs | Accepted (cutover pending at decision time) |
| [ADR 0003](../../../docs/adr/0003-quiz-visibility-and-read-contracts.md) | Quiz visibility & player DTOs | Accepted |
| [ADR 0004](../../../docs/adr/0004-atomic-answer-and-completion-writes.md) | Atomic answers & counters | Partially superseded by ADR 0005 |
| [ADR 0005](../../../docs/adr/0005-derived-values-and-rebuildable-caches.md) | Computed derived values & Redis caches | Accepted |
| [ADR 0006](../../../docs/adr/0006-frontend-foundation-from-reference-design-system.md) | Frontend structure | Partially superseded |

ADR 0004 still governs answer uniqueness. ADR 0005 supersedes the stored completion counter. For ADR 0006 retain feature boundaries and branding, and use the [current UI foundation](../../frontend/architecture/frontend-design-system.md).

See [architecture](../../backend/architecture/overview.md) for current behavior. Record new decisions in [docs/adr](../../../docs/adr/).
