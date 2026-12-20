# QuizMate documentation archive

Use this index to resolve paths in old Linear issues, comments and PRs. These records describe their own revision. They do not authorize commands or establish current coverage. For new work use the [workflow](../workflow.md) and [verification checklist](../verification.md).

## Evidence and renamed references

| Previous path | Location |
| --- | --- |
| `docs/aqua-pop.md` | [aqua-pop](../design-system/aqua-pop.md) |
| `docs/arcade/13-arcade-prototype.md` | [classic-prototype](../arcade/classic-prototype.md) |
| `docs/arcade/18-treasure-island.md` | [treasure-island](../arcade/treasure-island.md) |
| `frontend/VERIFICATION.md` | [frontend](qa/frontend.md) |
| `docs/aqua-pop-coverage.md` | [aqua-pop-coverage](qa/aqua-pop-coverage.md) |
| `docs/ux-pr6-qa.md` | [ux-pr6](qa/ux-pr6.md) |
| `docs/arcade/16-arcade-validation-and-rollout.md` | [arcade-rollout](qa/arcade-rollout.md) |

## Retired plans and guides

The links below pin the complete originals before consolidation. Offline, use `git show 33709c04:<previous-path>` with repository history available.

| Previous path at 33709c04 | Current owner or historical scope |
| --- | --- |
| [`TEMP-ui-tao-bai.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/TEMP-ui-tao-bai.md) | [Quiz Studio](../../kb/frontend/areas/quiz-studio.md) and [QUI-23](https://linear.app/quizmate/issue/QUI-23) |
| [`docs/review-refactor-plan.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/review-refactor-plan.md) | Historical review waves and open design questions below |
| [`docs/ux-completion-plan.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/ux-completion-plan.md) | [PR 6 evidence](qa/ux-pr6.md) |
| [`docs/aqua-pop-rollout.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/aqua-pop-rollout.md) | [Route matrix](qa/aqua-pop-coverage.md) and [QUI-42](https://linear.app/quizmate/issue/QUI-42) |
| [`docs/arcade/12-arcade-redesign-plan.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/12-arcade-redesign-plan.md) | [Arcade](../arcade/README.md) |
| [`docs/arcade/17-arcade-ux-plan.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/17-arcade-ux-plan.md) | [Practice UI](../../kb/frontend/areas/arcade.md) |
| [`docs/arcade/solo/pilot.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/solo/pilot.md) | Retired Solo experiment, including lab and research |
| [`docs/arcade/14-arcade-api.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/14-arcade-api.md) | [API and import](../../kb/areas/arcade.md) |
| [`docs/arcade/15-arcade-frontend.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/15-arcade-frontend.md) | [Boards and session recovery](../../kb/frontend/areas/arcade.md) |
| [`docs/backend-development.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/backend-development.md) | [Backend patterns](../../kb/patterns/) and [service boundaries](../../kb/architecture/layering.md) |
| [`docs/design-system/consistency-rules.md`](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/design-system/consistency-rules.md) | [CR-01 through CR-27](../design-system/README.md#consistency-rules) |

## Limits of the old evidence

- Studio drafts, UX plans and Aqua Pop checkboxes are historical proposals. The P12 matrix sampled routes, themes and viewport sizes. It did not exercise every interaction. PR 6 recorded navigation, keyboard, touch and previously saved empty drafts as follow-ups.
- The Arcade pilot recorded separate questions about migration on populated data, rollback, real content, assistive technology and moderated sessions. Confirm later evidence before making a release claim.
- The review waves raised SignalR batching, leaderboard rebuilds, derived counters, published-copy retention, family digest grouping and autosave payloads. They did not approve these changes. Consult [decisions](../../kb/architecture/decisions.md) and the owning area before reopening any item.
- Earlier backend layout and architecture test projects were retired. See the [previous refactor notes](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/kb/architecture/decisions.md#refactoring-status) for the transition.
