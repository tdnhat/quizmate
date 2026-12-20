# QuizMate

## Scope

- Start with the requested outcome. For planning or review, leave implementation untouched.
- Use the matching Linear issue in workspace `quizmate`, team `QUI`. Start with the description, latest decisions and relevant evidence. Verify the workspace before authorized writes. If unavailable, report pending sync and continue independent work.
- Run builds, project tests and lint only when explicitly requested. Commands in guides grant no permission. Implementation never implies permission to push, deploy or migrate a shared database.
- Preserve unrelated work. Keep local secrets and runtime logs out of commits.

## Choose by task

Use the matching skill for the current step. The Git links in `.agents/skills/` may appear as text on Windows. Open the canonical file below in that case.

| Task | Skill |
| --- | --- |
| Scope a feature, diagnose a bug or plan a change | [quizmate-spec](skills/quizmate-spec/SKILL.md) |
| Implement a .NET operation or data change | [quizmate-backend-change](skills/quizmate-backend-change/SKILL.md) |
| Implement a React flow or fix | [quizmate-frontend-feature](skills/quizmate-frontend-feature/SKILL.md) |
| Review a diff or verify acceptance | [quizmate-review](skills/quizmate-review/SKILL.md) |

## Context and handoff

- From the root run `python3 -B tools/kb.py area <key> --compact` or `fe-area <key> --compact`. Use `digest --list` or `fe-digest --list` then `--section <topic>` for missing context. Reuse relevant context in this session. Expand on uncertainty. Confirm behavior in source.
- Local bug with a known rule and no contract, persistence, access or concurrency risk? Go straight to the affected skill, reproduction, minimal fix and regression. For cross-stack work trace one user action end to end. Review retries and recovery for realtime or jobs.
- Follow the nearest maintained example. Use the [documentation map](docs/README.md) and [glossary](glossary.md) for targeted lookups. Skip historical plans, previous QA runs and whole generated catalogs by default.
- For schema, backfills or snapshots consult [EF migrations](kb/patterns/ef-migration.md). For autosave, publication or runtime revisions consult [draft and publish](kb/patterns/draft-publish.md). Apply these boundaries during planning and review too.
- Keep scope and stable AC IDs in Linear. Consult the [workflow](docs/workflow.md) for lifecycle questions. Update changed KB behavior. For indexed facts run `python3 -B tools/kb.py generate`, inspect the diff and run `python3 -B tools/kb.py check`. Never hand-edit catalogs.
- Report each AC once with [evidence and verdict](docs/verification.md#delivery-record), contract changes and risks. Distinguish local work, merge and release.

## Git naming

- Branches use `type/branch-name`, e.g. `fix/qui-21-blank-validation`. Never use `codex` anywhere in a branch name.
- Commit subjects use `type(scope): message`, e.g. `fix(studio): deduplicate blank errors (QUI-21)`.
