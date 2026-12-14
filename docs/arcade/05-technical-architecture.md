# Technical architecture

## Existing boundaries

The [Solo container](../../frontend/src/features/quizzes/containers/take-quiz.container.tsx) owns timing, publication selection, answer collection and submission recovery. The [answer model](../../frontend/src/features/quizzes/models/view/answer-input.model.ts) separates editable AnswerValue from request fields. The [request contract](../../frontend/src/features/quizzes/models/request/submit-result.request.ts) already carries question IDs and publication context.

Introduce an optional presentation layer inside eligible Solo play. Leave the shared Live answer view unchanged. No new route, REST field, database migration, SignalR event or question type is required for the pilot.

## Proposed client interfaces

| Component | Input → output | Responsibility |
| --- | --- | --- |
| Game registry | Mode ID → eligibility check and deferred renderer | Register connect, timeline and runner. Classic and mixed are selection policies. |
| Compatibility resolver | Selected policy + prepared question list → ordered question ID and renderer pairs | Apply the [matrix](03-game-design.md) once for preview and play. Recheck layout on resize. |
| Game controller | Question, current AnswerValue, disabled state and user actions → edited AnswerValue and completion state | Own local visual state, confirmation and cleanup. The parent retains answers. |
| Answer adapter | Question ID and AnswerValue → existing submission fields | Reuse current conversion and completeness utilities. Add explicit Timeline confirmation and distinct-target checks before submission. |

## Data flow

1. Read the same prepared Solo questions Classic receives. Keep server-provided IDs, match option strings and ordering. No solution data or public answer keys enter the renderer.
2. Connect emits matching values keyed by left answer ID, serialized as matchingPairs. Timeline emits ordering with a permutation of the original IDs, serialized as orderedAnswerIds. Runner emits choice with one ID, serialized as answerId.
3. Keep drafts and confirmations keyed by question ID for this run only. Clear confirmation on edits. Count each complete question once. On renderer failure unmount it, cancel animation and input handlers, and show Classic with the last draft.
4. On final submit check coverage against the prepared question list. Delegate quizId, publishedId, timeTaken, resultAnswers and duplicate-submit protection to the existing container. Never encode mode in assignment or retry fields.
5. Backend grading, completion counts, leaderboard eligibility and release rules follow ordinary Solo semantics. Discard cosmetic progress at exit. Never derive correctness from game progress.

## Rendering and future work

Use React and SVG for Connect and React with draggable cards plus move controls for Timeline. Prototype Runner in Canvas 2D and Phaser using identical fixtures. Prefer Canvas if both pass the [performance checks](07-testing-and-metrics.md). Select Phaser only if it alone passes. If neither passes, simplify movement and repeat the comparison. Load the selected renderer only for Runner.

A later Live design must decide server ownership of turns, team membership, private clues, reconnect snapshots and duplicate action handling before extending SignalR. Document separate practice validation before introducing any mechanic that depends on immediate correctness.
