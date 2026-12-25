# QuizMate

## Scope

- Start with the requested outcome. For planning or review, leave implementation untouched.
- Check Linear (`quizmate`, team `QM`) by ID or topic first. Read the matching issue, decisions and evidence. Verify the workspace before writes. For read-only work report the ID, no match or pending sync.
- Every implementation requires a [Linear issue](docs/workflow.md#implementation-tracking) before the first edit, regardless of skill. Search by outcome and reuse the matching open child under an [epic](docs/workflow.md#epics-and-issues). Create only missing work, with a complete description and actual Parent link. Without a confirmed QM ID, pause edits and continue read-only discovery.
- An implementation request authorizes issue creation and progress updates for that work. Set In Progress only during active work. [Self-review and close](docs/workflow.md#self-review-and-cleanup) verified outcomes without waiting for manual review. Record blockers, reconcile the epic and include the child ID in commits, PRs and the final report.
- Run builds, project tests and lint only when explicitly requested. Commands in guides grant no permission. Implementation never implies permission to push, deploy or migrate a shared database.
- Preserve unrelated work. Keep local secrets and runtime logs out of commits.

## Choose by task

Open one skill per step by deliverable. Reuse findings. For diagnosis plus repair, switch to qm-implement once cause and remedy are known.

| Current objective | Skill |
| --- | --- |
| Brainstorm, challenge an idea, define scope or prepare a reviewed plan | [qm-spec](.agents/skills/qm-spec/SKILL.md) |
| Map UI flows, review Stitch designs or prepare missing frames | [qm-design](.agents/skills/qm-design/SKILL.md) |
| Research GitHub or adopt an approach without a local precedent | [qm-pattern](.agents/skills/qm-pattern/SKILL.md) |
| Deliver defined behavior, a confirmed fix, tooling or docs | [qm-implement](.agents/skills/qm-implement/SKILL.md) |
| Isolate a fault or slowdown | [qm-debug](.agents/skills/qm-debug/SKILL.md) |
| Restructure or optimize with unchanged behavior | [qm-refactor](.agents/skills/qm-refactor/SKILL.md) |
| Review, audit, write tests or verify acceptance | [qm-verify](.agents/skills/qm-verify/SKILL.md) |
| Compare rendered UI with approved designs | [qm-visual-qa](.agents/skills/qm-visual-qa/SKILL.md) |
| Assess release readiness, rollback or an authorized rollout | [qm-release](.agents/skills/qm-release/SKILL.md) |

Use only the requested planning stages. Reuse settled decisions and follow the [short bug path](docs/workflow.md#bug-report) for local fixes.

## UI and release

- Follow the [Stitch workflow](docs/workflow.md#ui-design-and-comparison) for screen and interaction changes. Resolve the design with qm-design before dependent edits, implement with qm-implement and compare the rendered result with qm-visual-qa. Reuse approved decisions. Feed the evidence into qm-verify.
- Apply QuizMate terminology and localization to interface wording.
- Optional UI polish and deterministic anti-pattern checks use [Impeccable](kb/frontend/architecture/frontend-ui-review.md) with [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) and `.impeccable/config.json`; QuizMate Light Cyan, Stitch and CR rules take precedence.
- Use qm-release for [release work](docs/workflow.md#release). Check automatic deployment and migration triggers before any authorized action.

## Pattern discovery

Before adopting an unfamiliar pattern, library integration or architecture, check for a maintained local example with matching constraints. If none fits, use qm-pattern. Inspect credible GitHub implementations and report source links, trade-offs and the QuizMate adaptation before writing dependent code. Reuse valid research. If evidence is unavailable, pause dependent edits and continue independent work. Never guess.

## Context and handoff

- Choose a layer in [KB](kb/README.md). From the root run `python3 -B tools/kb.py area <key> --compact` or `fe-area <key> --compact`. Use `digest --list` or `fe-digest --list` then `--section <topic>` for missing context. Reuse relevant context in this session. Expand on uncertainty. Confirm behavior in source.
- For cross-stack work trace one user action end to end. Review retries and recovery for realtime or jobs.
- Follow the nearest maintained example. Use the [documentation map](docs/README.md) and [glossary](glossary.md) for targeted lookups. Skip historical plans, previous QA runs and whole generated catalogs by default.
- For schema, backfills or snapshots consult [EF migrations](kb/backend/patterns/ef-migration.md). For autosave, publication or runtime revisions consult [draft and publish](kb/shared/patterns/draft-publish.md). Apply these boundaries during planning and review too.
- Keep scope and stable AC IDs in Linear. Consult the [workflow](docs/workflow.md) for lifecycle questions. Update changed KB behavior. For indexed facts run `python3 -B tools/kb.py generate`, inspect the diff and run `python3 -B tools/kb.py check`. Never hand-edit catalogs.
- Report each AC once with [evidence and verdict](docs/verification.md#delivery-record), contract changes and risks. Distinguish local work, merge and release.

## Git naming

- Branches use `type/branch-name`, e.g. `fix/qm-21-blank-validation`. Never use `codex` anywhere in a branch name.
- Commit subjects use `type(scope): message`, e.g. `fix(studio): deduplicate blank errors (QM-21)`.
