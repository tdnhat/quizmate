# ADR 0003 — Scope quiz reads and publish player-facing DTOs

Date: 2026-12-09

Status: Accepted

## Context

Quiz detail previously included answer correctness and explanations. Private quizzes could also appear in public reads. React needs quiz previews, playable answer choices and access to authorized result review.

## Decision

Apply visibility in SQL before projecting quiz DTOs. Discovery and category lists expose public quizzes. Owners and admins can open private quizzes. An inaccessible private quiz returns 404. A result owner or admin can still read the authorized result after the quiz becomes private. A new participant needs the invite code to join a private live session.

Use the take-quiz DTO for reads by ID and slug. It contains question and option data without correctness flags or explanations. Authoring responses and authorized result reviews retain their answer details.

Return `items`, `totalCount`, `page` and `pageSize` on quiz lists. Apply the same visibility and filters to the count and the items. Use quiz ID to break sort ties.

## Consequences

React uses the paged response for discovery, category and library results. Review can still show the answers after an authorized result is available. A previously saved quiz is hidden from the library when it becomes inaccessible.
