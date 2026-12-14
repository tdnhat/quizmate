# Product requirements

## People and outcomes

- A learner practicing on a phone wants to move and manipulate answers, correct mistakes and review difficult material.
- A teacher wants a published quiz to work without rewriting questions or changing how results are interpreted.
- A learner using a keyboard or reduced motion wants equivalent choices and enough time to read.

## Pilot acceptance criteria

| ID | User action | Observable outcome |
| --- | --- | --- |
| R1 | Open a published, untimed, unassigned Solo practice quiz with the pilot enabled. | Classic stays first. Show Arcade only when at least one question qualifies. Exclude Exam, Live and Retry entry points. |
| R2 | Select a specific game or Mixed Play. | Show game coverage and Classic count before starting. Mixed Play appears only for two or more eligible games. |
| R3 | Start a run. | Keep every question in the supplied order. A specific mode uses Classic for all other questions. Mixed Play applies the matching game per question. |
| R4 | Change a choice, revisit a question or switch to Classic. | Preserve the latest answer by question ID. Switching presentation never creates another result or resets elapsed time. |
| R5 | Confirm a move. | Show the recorded action and local progress only. Reveal correctness and explanations only through permitted result review. |
| R6 | Finish or leave. | Require a complete response to every question for Arcade submission. Focus the first incomplete response. Leaving early discards local progress after confirmation and sends no partial result. |
| R7 | Review a graded result. | Use normal visibility rules. Offer existing Classic Retry only when eligible. Keep game rewards out of grading and leaderboards. |
| R8 | Return with the feature disabled. | Existing Classic routes and controls remain usable without loading a game renderer. |

## Example

A six-question quiz has one question of each supported type. Its SingleChoice has three short choices, its TrueFalse has two and its pairs and sequence fit the board. Runner covers two questions and leaves four in Classic. Mixed Play covers four and leaves MultipleChoice and FillInTheBlank in Classic. Both submit the same six question IDs.

## Boundaries

The MVP has no subset submissions, public Arcade rankings, saved inventories, authoring changes or new grading rules. A future subset practice mode needs explicit policies for progress, analytics and eligibility before it can save results. Existing Retry is reserved for missed questions from an eligible result.
