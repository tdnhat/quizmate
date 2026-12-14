---
kind: fe-area
area: question-bank
routes: ["/question-bank"]
backend_areas: [question-bank, quizzes]
exemplar: frontend/src/features/question-bank/hooks/question-bank.queries.ts
target: "features/question-bank"
owner: frontend
status: as-built
updated: 2026-12-14
---

## Owns

Teacher and admin question browsing, owner/admin editing, copying questions into Studio and generating a draft from ordered matrix rules. Queries are scoped to the signed-in user. Public sharing gives other teachers read access, including answers.

## List navigation

Opening an item from the list sets `bankDrawer` in router state. The detail drawer supports adjacent questions and preserves the query. A direct item URL renders the standalone editor.

## Integration

Studio supplies the six-type editor, grading mapper and validation. Import saves a snapshot before copying questions from the same subject. Retry uses that snapshot version. Once the copy succeeds, retry only reads the draft. A generated quiz opens in Studio for review.

The shared question renderer handles prompt text and media. Student preview uses the take response and never requests a bank item.
