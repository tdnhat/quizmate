---
kind: fe-area
area: family
routes: ["/family", "/account/complete-upgrade"]
backend_areas: [account, analytics]
exemplar: frontend/src/features/family/hooks/family.queries.ts
target: "features/family"
owner: frontend
status: as-built
updated: 2026-12-13
---

## Owns

Parent Home and Family reuse the weekly digest list, read action and identity checks. Parent Home filters by the selected child. Invited links have a direct unlink action with confirmation. Managed children keep reset and upgrade controls. An invitation can be copied only after creation.

Parent and student links, invitation codes, managed accounts, child progress and the weekly inbox. Parent and student sections can appear together. Managed links cannot be removed from this screen. The upgrade request leaves permissions unchanged until the email recipient confirms and sets a password.

## Access and freshness

Account, child, unread filter and page identify the relevant queries. Changing child remounts the report panel. When a link disappears the affected subtree unmounts and inactive family queries expire immediately. Access errors close the reports and invalidate the active link list. The list refreshes on focus and on `AccessChanged` pushes (`app/use-account-updates.ts`); it polls every 30 seconds only while the realtime connection is down (`pollLinksWhileOffline`, checked after each fetch). Types live in `models/request` and `models/response` (`LinkedChildResponse`, `WeeklyDigestResponse`, …).

New upgrade links use a fragment. The public completion route accepts older query links as well, replaces the URL and posts without a bearer token. No token is written to browser storage or query keys. Reloading requires reopening the email.

- Parent home remembers the linked student per user in tab storage. /family?childId= selects a validated child. A specific digest takes precedence and revoked links block the panel.
