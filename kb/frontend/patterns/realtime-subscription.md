---
kind: fe-pattern
name: realtime-subscription
applies_to: [live-sessions]
exemplar: [frontend/src/shared/realtime/realtime-client.ts, frontend/src/features/live-sessions/host-session.page.tsx]
target: "SignalR hub lifecycle and typed numeric message codes"
related: [backend/patterns/realtime-push]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Subscribing to live classroom session updates or leaderboard pushes over SignalR.

## Steps

1. Import numeric codes from `frontend/src/shared/realtime/realtime-codes.ts`; never hardcode magic numbers.
2. Connect and manage subscriptions through `frontend/src/shared/realtime/realtime-client.ts`.
3. Re-sync REST state after reconnects so missed events never leave stale UI.
