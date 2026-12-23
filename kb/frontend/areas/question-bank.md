---
kind: fe-area
area: question-bank
routes: ["/question-bank"]
backend_areas: [question-bank, quizzes]
exemplar: frontend/src/features/question-bank/hooks/question-bank.queries.ts
target: "features/question-bank"
owner: frontend
status: as-built
updated: 2026-12-15
---

## Owns

Open /question-bank?matrix=1 to start a matrix. Each nonzero cell becomes an ordered rule for its topic and cognitive level, in row order. Detailed rules support question type restrictions. Switching modes keeps inputs separate and only submits the active mode.

Teacher and admin question browsing, owner/admin editing, copying questions into Studio and generating a draft from ordered matrix rules. Queries are scoped to the signed-in user. Public sharing gives other teachers read access, including answers.

## List navigation

Opening an item from the list sets `bankDrawer` in router state. The detail drawer supports adjacent questions and preserves the query. A direct item URL renders the standalone editor.

## Integration

A new choice or true/false question starts with no correct answer. The editor runs publish validation before saving and focuses the first choice on missing selection. The group alert clears on selection. New questions start with settings collapsed.

The Studio sources tab filters by source, type, cognitive level and tag. Selection spans pages within one subject. The first selection scopes an unassigned draft, with the subject applied on import confirmation. The standalone URL remains available for existing links. Matrix creation from Studio offers a separate link to the generated draft.

Studio supplies the six-type editor, grading mapper and validation. Import saves a snapshot before copying questions from the same subject. Retry uses that snapshot version. Once the copy succeeds, retry only reads the draft. A generated quiz opens in Studio for review.

The shared question renderer handles prompt text and media. Student preview uses the take response and never requests a bank item.

## Filters and cache

`utils/list-filter.utility.ts` reads list navigation with Mine as the default. MatrixDialog starts with All and passes its scope to both preview and generation. `utils/rules.utility.ts` validates rule combinations and `mappers/item.mapper.ts` builds the save payload.

Item detail uses the shared query freshness window. Writes refresh the current account's lists. Editing invalidates the matching detail and deletion evicts it. The mutation cache regression lives in `hooks/question-bank.queries.test.tsx`.

For a 400 MatrixShortage, ruleIndex identifies the submitted rule after zero cells are omitted. Highlight only that cell and clear the alert when inputs change. Use requested and available from the response.

